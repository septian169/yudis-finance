
import os
import secrets
import time

from dotenv import load_dotenv
from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel

from app.core.security import (
    create_access_token,
    decode_access_token,
    verify_password,
)

load_dotenv()

router = APIRouter(
    prefix="/auth",
    tags=["Authentication"],
)

bearer_scheme = HTTPBearer(auto_error=False)

AUTH_USERNAME = os.getenv("AUTH_USERNAME")
AUTH_PASSWORD_HASH = os.getenv("AUTH_PASSWORD_HASH")

# ==========================================
# LOGIN RATE LIMIT
# ==========================================

MAX_LOGIN_ATTEMPTS = 5
LOGIN_WINDOW_SECONDS = 60

# Format:
# IP Address: (window_start, failed_attempts)
login_attempts = {}


def get_client_ip(request: Request) -> str:
    """
    Mengambil IP address client yang mengakses backend.
    """

    if request.client:
        return request.client.host

    return "unknown"


def check_login_rate_limit(client_ip: str):
    """
    Memeriksa apakah IP masih diperbolehkan login.
    """

    now = time.monotonic()

    record = login_attempts.get(client_ip)

    if record is None:
        return

    window_start, attempts = record

    # Reset jika periode 60 detik sudah berlalu
    if now - window_start >= LOGIN_WINDOW_SECONDS:
        login_attempts.pop(client_ip, None)
        return

    # Jika sudah mencapai batas percobaan
    if attempts >= MAX_LOGIN_ATTEMPTS:
        remaining = int(
            LOGIN_WINDOW_SECONDS - (now - window_start)
        )

        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=(
                "Terlalu banyak percobaan login gagal. "
                f"Silakan coba lagi dalam {remaining + 1} detik."
            ),
        )


def record_failed_login(client_ip: str):
    """
    Mencatat percobaan login yang gagal.
    """

    now = time.monotonic()

    record = login_attempts.get(client_ip)

    if record is None:
        login_attempts[client_ip] = (now, 1)
        return

    window_start, attempts = record

    # Jika window sudah habis, mulai hitungan baru
    if now - window_start >= LOGIN_WINDOW_SECONDS:
        login_attempts[client_ip] = (now, 1)
        return

    # Tambah jumlah kegagalan
    login_attempts[client_ip] = (
        window_start,
        attempts + 1,
    )


def reset_failed_login(client_ip: str):
    """
    Menghapus catatan kegagalan setelah login berhasil.
    """

    login_attempts.pop(client_ip, None)


def cleanup_expired_attempts():
    """
    Membersihkan data percobaan yang sudah kedaluwarsa.
    """

    now = time.monotonic()

    expired_ips = [
        ip
        for ip, (window_start, _) in login_attempts.items()
        if now - window_start >= LOGIN_WINDOW_SECONDS
    ]

    for ip in expired_ips:
        login_attempts.pop(ip, None)


# ==========================================
# REQUEST / RESPONSE SCHEMAS
# ==========================================


class LoginRequest(BaseModel):
    username: str
    password: str


class LoginResponse(BaseModel):
    access_token: str
    token_type: str
    username: str


# ==========================================
# AUTHENTICATION
# ==========================================


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(
        bearer_scheme
    ),
) -> str:
    """
    Memvalidasi token login.
    Digunakan untuk melindungi endpoint keuangan.
    """

    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Silakan login terlebih dahulu.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        payload = decode_access_token(
            credentials.credentials
        )

        username = payload.get("sub")

        if not username or not AUTH_USERNAME:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token tidak valid.",
            )

        if not secrets.compare_digest(
            username,
            AUTH_USERNAME,
        ):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token tidak valid.",
            )

        return username

    except HTTPException:
        raise

    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token tidak valid atau sudah kedaluwarsa.",
            headers={"WWW-Authenticate": "Bearer"},
        )


# ==========================================
# LOGIN ENDPOINT
# ==========================================


@router.post(
    "/login",
    response_model=LoginResponse,
)
def login(
    payload: LoginRequest,
    request: Request,
):
    """
    Login menggunakan username dan password.

    Rate limit:
    Maksimal 5 percobaan gagal dalam 60 detik
    per IP address.
    """

    client_ip = get_client_ip(request)

    # Bersihkan data yang sudah kedaluwarsa
    cleanup_expired_attempts()

    # Periksa rate limit sebelum memvalidasi password
    check_login_rate_limit(client_ip)

    if not AUTH_USERNAME or not AUTH_PASSWORD_HASH:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Konfigurasi akun belum lengkap.",
        )

    username_valid = secrets.compare_digest(
        payload.username,
        AUTH_USERNAME,
    )

    password_valid = verify_password(
        payload.password,
        AUTH_PASSWORD_HASH,
    )

    # Jika username atau password salah
    if not username_valid or not password_valid:
        record_failed_login(client_ip)

        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Username atau password salah.",
        )

    # Login berhasil, reset hitungan gagal IP ini
    reset_failed_login(client_ip)

    # Buat token JWT
    token = create_access_token(
        subject=AUTH_USERNAME,
    )

    return LoginResponse(
        access_token=token,
        token_type="bearer",
        username=AUTH_USERNAME,
    )


# ==========================================
# CURRENT USER
# ==========================================


@router.get("/me")
def get_me(
    current_user: str = Depends(get_current_user),
):
    """
    Mengecek token login dan mengembalikan akun aktif.
    """

    return {
        "username": current_user,
        "authenticated": True,
    }

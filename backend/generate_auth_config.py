
import secrets
from getpass import getpass

from pwdlib import PasswordHash


hasher = PasswordHash.recommended()

print("=== YUDIS FINANCE AUTH SETUP ===")
print()

username = input("Masukkan username login: ").strip()

if not username:
    raise ValueError("Username tidak boleh kosong.")

password = getpass("Masukkan password login: ")
confirmation = getpass("Ulangi password: ")

if password != confirmation:
    raise ValueError("Password tidak cocok.")

if len(password) < 12:
    raise ValueError(
        "Password minimal 12 karakter. Jalankan ulang script."
    )

hashed_password = hasher.hash(password)

jwt_secret = secrets.token_urlsafe(48)

print()
print("=" * 50)
print("SALIN KONFIGURASI BERIKUT KE FILE backend/.env")
print("=" * 50)
print()
print(f"AUTH_USERNAME={username}")
print(f"AUTH_PASSWORD_HASH={hashed_password}")
print(f"JWT_SECRET_KEY={jwt_secret}")
print("ACCESS_TOKEN_EXPIRE_MINUTES=60")
print()
print("JANGAN BAGIKAN HASH ATAU JWT SECRET INI.")

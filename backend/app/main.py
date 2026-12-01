
from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware

from app.api.auth import router as auth_router
from app.api.auth import get_current_user

from app.api.transactions import router as transactions_router
from app.api.categories import router as categories_router
from app.api.savings import router as savings_router
from app.api.dashboard import router as dashboard_router
from app.api.backup import router as backup_router

from app.database.connection import test_connection


app = FastAPI(
    title="Yudis Finance API",
    description="Backend API untuk aplikasi keuangan pribadi Yudis Finance",
    version="1.0.0",
)


# ==============================
# CORS
# ==============================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==============================
# AUTHENTICATION ROUTER
# Login tidak membutuhkan token
# ==============================

app.include_router(auth_router)


# ==============================
# PROTECTED FINANCE ROUTERS
# Seluruh endpoint router wajib login
# ==============================

protected_dependencies = [
    Depends(get_current_user)
]

app.include_router(
    transactions_router,
    dependencies=protected_dependencies,
)

app.include_router(
    categories_router,
    dependencies=protected_dependencies,
)

app.include_router(
    savings_router,
    dependencies=protected_dependencies,
)

app.include_router(
    dashboard_router,
    dependencies=protected_dependencies,
)

app.include_router(
    backup_router,
    dependencies=protected_dependencies,
)


# ==============================
# PUBLIC GENERAL ENDPOINTS
# ==============================

@app.get("/")
def home():
    return {
        "app": "Yudis Finance",
        "status": "running",
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "app": "Yudis Finance",
    }


@app.get("/db-check")
def database_check():
    try:
        test_connection()

        return {
            "status": "connected",
            "database": "available",
        }

    except Exception:
        return {
            "status": "error",
            "database": "unavailable",
        }

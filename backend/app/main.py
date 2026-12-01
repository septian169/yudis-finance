
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.transactions import router as transactions_router
from app.api.categories import router as categories_router
from app.api.savings import router as savings_router
from app.api.dashboard import router as dashboard_router
from app.database.connection import test_connection
from app.api.backup import router as backup_router

app = FastAPI(
    title="Yudis Finance API",
    description="Backend API untuk aplikasi keuangan pribadi Yudis Finance",
    version="1.0.0",
)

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

app.include_router(transactions_router)
app.include_router(categories_router)
app.include_router(savings_router)
app.include_router(dashboard_router)
app.include_router(backup_router)


@app.get("/")
def home():
    return {
        "app": "Yudis Finance",
        "message": "Backend berhasil berjalan!",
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
        version = test_connection()

        return {
            "status": "connected",
            "database": "yudis_finance",
            "message": "Database berhasil terhubung!",
            "postgresql_version": version,
        }

    except Exception as error:
        return {
            "status": "error",
            "message": str(error),
        }

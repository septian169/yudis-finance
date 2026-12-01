
import json
from datetime import date, datetime
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models import (
    Category,
    Transaction,
    SavingsTransaction,
    AppSetting,
)


router = APIRouter(
    prefix="/backup",
    tags=["Backup & Restore"],
)


class BackupRestoreRequest(BaseModel):
    backup: dict


# ==========================================
# SERIALIZATION
# ==========================================

def serialize_value(value):
    if isinstance(value, (datetime, date)):
        return value.isoformat()

    if isinstance(value, Decimal):
        return str(value)

    return value


def serialize_model(model, columns):
    return {
        column: serialize_value(getattr(model, column))
        for column in columns
    }


# ==========================================
# EXPORT BACKUP
# ==========================================

@router.get("/export")
def export_backup(db: Session = Depends(get_db)):

    categories = (
        db.query(Category)
        .order_by(Category.id)
        .all()
    )

    transactions = (
        db.query(Transaction)
        .order_by(Transaction.id)
        .all()
    )

    savings = (
        db.query(SavingsTransaction)
        .order_by(SavingsTransaction.id)
        .all()
    )

    settings = (
        db.query(AppSetting)
        .order_by(AppSetting.id)
        .all()
    )

    backup_data = {
        "app": "Yudis Finance",
        "version": 1,
        "created_at": datetime.now().isoformat(),
        "data": {
            "categories": [
                serialize_model(
                    item,
                    [
                        "id",
                        "name",
                        "type",
                        "is_active",
                        "created_at",
                    ],
                )
                for item in categories
            ],

            "transactions": [
                serialize_model(
                    item,
                    [
                        "id",
                        "type",
                        "amount",
                        "category_id",
                        "description",
                        "transaction_date",
                        "source",
                        "created_at",
                    ],
                )
                for item in transactions
            ],

            "savings_transactions": [
                serialize_model(
                    item,
                    [
                        "id",
                        "type",
                        "amount",
                        "description",
                        "transaction_date",
                        "source",
                        "created_at",
                    ],
                )
                for item in savings
            ],

            "app_settings": [
                serialize_model(
                    item,
                    [
                        "id",
                        "key",
                        "value",
                        "updated_at",
                    ],
                )
                for item in settings
            ],
        },
    }

    filename = (
        f"yudis-finance-backup-"
        f"{datetime.now().strftime('%Y%m%d-%H%M%S')}.json"
    )

    return JSONResponse(
        content=backup_data,
        headers={
            "Content-Disposition": (
                f'attachment; filename="{filename}"'
            )
        },
    )


# ==========================================
# RESTORE BACKUP
# ==========================================

@router.post("/restore")
def restore_backup(
    request: BackupRestoreRequest,
    db: Session = Depends(get_db),
):

    backup = request.backup

    # Validasi aplikasi
    if backup.get("app") != "Yudis Finance":
        raise HTTPException(
            status_code=400,
            detail="File backup bukan berasal dari Yudis Finance.",
        )

    # Validasi versi
    if backup.get("version") != 1:
        raise HTTPException(
            status_code=400,
            detail="Versi file backup tidak didukung.",
        )

    data = backup.get("data")

    required_tables = [
        "categories",
        "transactions",
        "savings_transactions",
        "app_settings",
    ]

    # Validasi struktur data
    if not isinstance(data, dict) or any(
        not isinstance(data.get(table), list)
        for table in required_tables
    ):
        raise HTTPException(
            status_code=400,
            detail="Struktur file backup tidak valid.",
        )

    try:

        # ======================================
        # SIAPKAN DATA KATEGORI
        # ======================================

        categories_data = []

        for item in data["categories"]:
            item = item.copy()

            if item.get("created_at"):
                item["created_at"] = datetime.fromisoformat(
                    item["created_at"]
                )

            categories_data.append(
                Category(**item)
            )

        # ======================================
        # SIAPKAN DATA TRANSAKSI
        # ======================================

        transactions_data = []

        for item in data["transactions"]:
            item = item.copy()

            item["amount"] = Decimal(
                str(item["amount"])
            )

            item["transaction_date"] = date.fromisoformat(
                item["transaction_date"]
            )

            if item.get("created_at"):
                item["created_at"] = datetime.fromisoformat(
                    item["created_at"]
                )

            transactions_data.append(
                Transaction(**item)
            )

        # ======================================
        # SIAPKAN DATA TABUNGAN
        # ======================================

        savings_data = []

        for item in data["savings_transactions"]:
            item = item.copy()

            item["amount"] = Decimal(
                str(item["amount"])
            )

            item["transaction_date"] = date.fromisoformat(
                item["transaction_date"]
            )

            if item.get("created_at"):
                item["created_at"] = datetime.fromisoformat(
                    item["created_at"]
                )

            savings_data.append(
                SavingsTransaction(**item)
            )

        # ======================================
        # SIAPKAN DATA PENGATURAN
        # ======================================

        settings_data = []

        for item in data["app_settings"]:
            item = item.copy()

            if item.get("updated_at"):
                item["updated_at"] = datetime.fromisoformat(
                    item["updated_at"]
                )

            settings_data.append(
                AppSetting(**item)
            )

        # ======================================
        # HAPUS DATA LAMA
        # ======================================

        db.query(Transaction).delete(
            synchronize_session=False
        )

        db.query(SavingsTransaction).delete(
            synchronize_session=False
        )

        db.query(Category).delete(
            synchronize_session=False
        )

        db.query(AppSetting).delete(
            synchronize_session=False
        )

        # ======================================
        # MASUKKAN KEMBALI DATA BACKUP
        # ======================================

        db.add_all(categories_data)
        db.flush()

        db.add_all(transactions_data)
        db.add_all(savings_data)
        db.add_all(settings_data)

        db.flush()

        # ======================================
        # SINKRONKAN SEQUENCE ID POSTGRESQL
        # ======================================

        for table in [
            "categories",
            "transactions",
            "savings_transactions",
            "app_settings",
        ]:

            db.execute(
                text(
                    f"""
                    SELECT setval(
                        pg_get_serial_sequence('{table}', 'id'),
                        COALESCE(MAX(id), 1),
                        MAX(id) IS NOT NULL
                    )
                    FROM {table}
                    """
                )
            )

        # Simpan perubahan
        db.commit()

        return {
            "message": "Restore data berhasil.",
            "restored": {
                "categories": len(categories_data),
                "transactions": len(transactions_data),
                "savings_transactions": len(savings_data),
                "app_settings": len(settings_data),
            },
        }

    except Exception as error:

        db.rollback()

        raise HTTPException(
            status_code=400,
            detail=(
                "Restore gagal. Perubahan database "
                f"telah dibatalkan: {str(error)}"
            ),
        )

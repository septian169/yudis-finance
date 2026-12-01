from datetime import date
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.savings_transaction import SavingsTransaction

router = APIRouter(prefix="/savings", tags=["Savings"])


# =========================
# SCHEMA
# =========================

class SavingsCreate(BaseModel):
    type: str
    amount: Decimal = Field(gt=0)
    description: str | None = None
    transaction_date: date | None = None
    source: str = "web"


# =========================
# GET RIWAYAT TABUNGAN
# =========================

@router.get("")
def get_savings_transactions(
    db: Session = Depends(get_db),
):
    transactions = (
        db.query(SavingsTransaction)
        .order_by(
            SavingsTransaction.transaction_date.desc(),
            SavingsTransaction.id.desc(),
        )
        .all()
    )

    return [
        {
            "id": transaction.id,
            "type": transaction.type,
            "amount": transaction.amount,
            "description": transaction.description,
            "transaction_date": transaction.transaction_date,
            "source": transaction.source,
            "created_at": transaction.created_at,
        }
        for transaction in transactions
    ]


# =========================
# GET RINGKASAN TABUNGAN
# =========================

@router.get("/summary")
def get_savings_summary(
    db: Session = Depends(get_db),
):
    transactions = db.query(SavingsTransaction).all()

    total_deposit = sum(
        (
            transaction.amount
            for transaction in transactions
            if transaction.type == "deposit"
        ),
        Decimal("0"),
    )

    total_withdrawal = sum(
        (
            transaction.amount
            for transaction in transactions
            if transaction.type == "withdrawal"
        ),
        Decimal("0"),
    )

    balance = total_deposit - total_withdrawal

    return {
        "total_deposit": total_deposit,
        "total_withdrawal": total_withdrawal,
        "balance": balance,
        "transaction_count": len(transactions),
    }


# =========================
# POST TAMBAH TRANSAKSI TABUNGAN
# =========================

@router.post("")
def create_savings_transaction(
    data: SavingsCreate,
    db: Session = Depends(get_db),
):
    if data.type not in ["deposit", "withdrawal"]:
        raise HTTPException(
            status_code=400,
            detail="Jenis transaksi harus deposit atau withdrawal",
        )

    if data.source not in ["web", "telegram"]:
        raise HTTPException(
            status_code=400,
            detail="Source harus web atau telegram",
        )

    if data.type == "withdrawal":
        current_balance = sum(
            (
                transaction.amount
                if transaction.type == "deposit"
                else -transaction.amount
                for transaction in db.query(SavingsTransaction).all()
            ),
            Decimal("0"),
        )

        if data.amount > current_balance:
            raise HTTPException(
                status_code=400,
                detail="Saldo tabungan tidak mencukupi untuk penarikan",
            )

    new_transaction = SavingsTransaction(
        type=data.type,
        amount=data.amount,
        description=data.description,
        transaction_date=data.transaction_date or date.today(),
        source=data.source,
    )

    db.add(new_transaction)
    db.commit()
    db.refresh(new_transaction)

    return {
        "message": "Transaksi tabungan berhasil ditambahkan",
        "data": {
            "id": new_transaction.id,
            "type": new_transaction.type,
            "amount": new_transaction.amount,
            "description": new_transaction.description,
            "transaction_date": new_transaction.transaction_date,
            "source": new_transaction.source,
        },
    }


# =========================
# DELETE TRANSAKSI TABUNGAN
# =========================

@router.delete("/{transaction_id}")
def delete_savings_transaction(
    transaction_id: int,
    db: Session = Depends(get_db),
):
    transaction = (
        db.query(SavingsTransaction)
        .filter(SavingsTransaction.id == transaction_id)
        .first()
    )

    if not transaction:
        raise HTTPException(
            status_code=404,
            detail="Transaksi tabungan tidak ditemukan",
        )

    db.delete(transaction)
    db.commit()

    return {
        "message": "Transaksi tabungan berhasil dihapus",
    }
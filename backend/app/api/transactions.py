
from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models import Category, Transaction
from app.schemas.transaction import (
    TransactionCreate,
    TransactionResponse,
    TransactionUpdate,
)

router = APIRouter(prefix="/transactions", tags=["Transactions"])

DbSession = Annotated[Session, Depends(get_db)]


def validate_category(
    db: Session,
    category_id: int | None,
    transaction_type: str,
):
    if category_id is None:
        return

    category = db.query(Category).filter(
        Category.id == category_id
    ).first()

    if category is None:
        raise HTTPException(
            status_code=404,
            detail="Kategori tidak ditemukan.",
        )

    if category.type != transaction_type:
        raise HTTPException(
            status_code=400,
            detail="Kategori tidak sesuai dengan jenis transaksi.",
        )


@router.post(
    "",
    response_model=TransactionResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_transaction(
    payload: TransactionCreate,
    db: DbSession,
):
    validate_category(
        db,
        payload.category_id,
        payload.type,
    )

    transaction = Transaction(
        type=payload.type,
        amount=payload.amount,
        category_id=payload.category_id,
        description=payload.description,
        transaction_date=payload.transaction_date or date.today(),
        source=payload.source,
    )

    db.add(transaction)
    db.commit()
    db.refresh(transaction)

    return transaction


@router.get("", response_model=list[TransactionResponse])
def get_transactions(
    db: DbSession,
    transaction_type: str | None = Query(
        default=None,
        alias="type",
    ),
    category_id: int | None = None,
    start_date: date | None = None,
    end_date: date | None = None,
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
):
    query = db.query(Transaction)

    if transaction_type is not None:
        if transaction_type not in ["income", "expense"]:
            raise HTTPException(
                status_code=400,
                detail="Type harus income atau expense.",
            )
        query = query.filter(Transaction.type == transaction_type)

    if category_id is not None:
        query = query.filter(
            Transaction.category_id == category_id
        )

    if start_date is not None:
        query = query.filter(
            Transaction.transaction_date >= start_date
        )

    if end_date is not None:
        query = query.filter(
            Transaction.transaction_date <= end_date
        )

    return (
        query.order_by(Transaction.transaction_date.desc(), Transaction.id.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )


@router.get("/{transaction_id}", response_model=TransactionResponse)
def get_transaction(
    transaction_id: int,
    db: DbSession,
):
    transaction = db.query(Transaction).filter(
        Transaction.id == transaction_id
    ).first()

    if transaction is None:
        raise HTTPException(
            status_code=404,
            detail="Transaksi tidak ditemukan.",
        )

    return transaction


@router.put("/{transaction_id}", response_model=TransactionResponse)
def update_transaction(
    transaction_id: int,
    payload: TransactionUpdate,
    db: DbSession,
):
    transaction = db.query(Transaction).filter(
        Transaction.id == transaction_id
    ).first()

    if transaction is None:
        raise HTTPException(
            status_code=404,
            detail="Transaksi tidak ditemukan.",
        )

    update_data = payload.model_dump(exclude_unset=True)

    new_type = update_data.get("type", transaction.type)
    new_category_id = update_data.get(
        "category_id",
        transaction.category_id,
    )

    validate_category(
        db,
        new_category_id,
        new_type,
    )

    for field, value in update_data.items():
        setattr(transaction, field, value)

    db.commit()
    db.refresh(transaction)

    return transaction


@router.delete("/{transaction_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_transaction(
    transaction_id: int,
    db: DbSession,
):
    transaction = db.query(Transaction).filter(
        Transaction.id == transaction_id
    ).first()

    if transaction is None:
        raise HTTPException(
            status_code=404,
            detail="Transaksi tidak ditemukan.",
        )

    db.delete(transaction)
    db.commit()

    return None

from datetime import date
from decimal import Decimal

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.transaction import Transaction
from app.models.savings_transaction import SavingsTransaction


router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


def get_month_range(target_date: date):
    first_day = target_date.replace(day=1)

    if target_date.month == 12:
        next_month = date(target_date.year + 1, 1, 1)
    else:
        next_month = date(target_date.year, target_date.month + 1, 1)

    return first_day, next_month


def get_last_six_months():
    today = date.today()
    months = []

    for i in range(5, -1, -1):
        month = today.month - i
        year = today.year

        while month <= 0:
            month += 12
            year -= 1

        months.append(date(year, month, 1))

    return months


def calculate_totals(transactions, transaction_type):
    return sum(
        (
            transaction.amount
            for transaction in transactions
            if transaction.type == transaction_type
        ),
        Decimal("0"),
    )


@router.get("/summary")
def get_dashboard_summary(db: Session = Depends(get_db)):
    # Ambil seluruh transaksi keuangan
    transactions = db.query(Transaction).all()

    # Ambil seluruh transaksi tabungan
    savings_transactions = db.query(SavingsTransaction).all()

    # Total income dan expense sepanjang waktu
    total_income = calculate_totals(transactions, "income")
    total_expense = calculate_totals(transactions, "expense")

    # Total setoran dan penarikan tabungan
    total_deposit = calculate_totals(savings_transactions, "deposit")
    total_withdrawal = calculate_totals(savings_transactions, "withdrawal")

    # Saldo tabungan
    savings_balance = total_deposit - total_withdrawal

    # Saldo tersedia
    available_balance = (
        total_income
        - total_expense
        - total_deposit
        + total_withdrawal
    )

    # Total seluruh keuangan
    total_finances = available_balance + savings_balance

    # Perhitungan transaksi bulan ini
    today = date.today()
    first_day, next_month = get_month_range(today)

    monthly_transactions = [
        transaction
        for transaction in transactions
        if first_day <= transaction.transaction_date < next_month
    ]

    monthly_savings = [
        transaction
        for transaction in savings_transactions
        if first_day <= transaction.transaction_date < next_month
    ]

    monthly_income = calculate_totals(
        monthly_transactions,
        "income",
    )

    monthly_expense = calculate_totals(
        monthly_transactions,
        "expense",
    )

    monthly_deposit = calculate_totals(
        monthly_savings,
        "deposit",
    )

    monthly_withdrawal = calculate_totals(
        monthly_savings,
        "withdrawal",
    )

    # Grafik enam bulan terakhir
    monthly_chart = []

    for month_date in get_last_six_months():
        if month_date.month == 12:
            next_month_date = date(month_date.year + 1, 1, 1)
        else:
            next_month_date = date(
                month_date.year,
                month_date.month + 1,
                1,
            )

        month_transactions = [
            transaction
            for transaction in transactions
            if month_date <= transaction.transaction_date < next_month_date
        ]

        month_income = calculate_totals(
            month_transactions,
            "income",
        )

        month_expense = calculate_totals(
            month_transactions,
            "expense",
        )

        monthly_chart.append(
            {
                "month": month_date.strftime("%b"),
                "year": month_date.year,
                "income": month_income,
                "expense": month_expense,
            }
        )

    # Transaksi terbaru (income/expense)
    recent_transactions = sorted(
        transactions,
        key=lambda transaction: (
            transaction.transaction_date,
            transaction.id,
        ),
        reverse=True,
    )[:5]

    recent_data = []

    for transaction in recent_transactions:
        recent_data.append(
            {
                "id": transaction.id,
                "type": transaction.type,
                "amount": transaction.amount,
                "description": transaction.description,
                "category": (
                    transaction.category.name
                    if transaction.category
                    else "Tanpa Kategori"
                ),
                "transaction_date": transaction.transaction_date,
                "source": transaction.source,
            }
        )

    return {
        "summary": {
            "total_income": total_income,
            "total_expense": total_expense,
            "available_balance": available_balance,
            "total_savings": savings_balance,
            "total_finances": total_finances,
        },
        "monthly": {
            "income": monthly_income,
            "expense": monthly_expense,
            "savings_deposit": monthly_deposit,
            "savings_withdrawal": monthly_withdrawal,
        },
        "chart": monthly_chart,
        "recent_transactions": recent_data,
    }
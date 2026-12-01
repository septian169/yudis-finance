
import os
import logging
from pathlib import Path
from datetime import date, datetime
from decimal import Decimal, InvalidOperation

from dotenv import load_dotenv
from telegram import (
    Update,
    InlineKeyboardButton,
    InlineKeyboardMarkup,
)
from telegram.ext import (
    Application,
    CommandHandler,
    ConversationHandler,
    ContextTypes,
    MessageHandler,
    CallbackQueryHandler,
    filters,
)

from app.database.connection import SessionLocal
from app.models.transaction import Transaction
from app.models.savings_transaction import SavingsTransaction
from app.models.category import Category


# ==========================================
# KONFIGURASI
# ==========================================

BASE_DIR = Path(__file__).resolve().parents[2]
load_dotenv(BASE_DIR / ".env")

TOKEN = os.getenv("TELEGRAM_BOT_TOKEN")
ALLOWED_USER_ID = os.getenv("TELEGRAM_ALLOWED_USER_ID")

logging.basicConfig(
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
    level=logging.INFO,
)

logger = logging.getLogger(__name__)


# ==========================================
# STATUS PERCAKAPAN
# ==========================================

AMOUNT, CATEGORY, DESCRIPTION, TRANSACTION_DATE = range(4)

INCOME_AMOUNT, INCOME_CATEGORY, INCOME_DESCRIPTION, INCOME_DATE = range(4, 8)

DELETE_ID, DELETE_CONFIRM = range(8, 10)

EDIT_ID, EDIT_FIELD, EDIT_VALUE, EDIT_CONFIRM = range(10, 14)


# ==========================================
# HELPER
# ==========================================

def rupiah(value):
    return f"Rp{value:,.0f}".replace(",", ".")


def check_access(update: Update):
    if not ALLOWED_USER_ID:
        return False

    user = update.effective_user

    return (
        user is not None
        and str(user.id) == ALLOWED_USER_ID.strip()
    )


def parse_amount(value):
    value = value.strip().replace("Rp", "").replace(" ", "")
    value = value.replace(".", "").replace(",", ".")

    try:
        amount = Decimal(value)
    except InvalidOperation:
        return None

    if not amount.is_finite() or amount <= 0:
        return None

    if amount.as_tuple().exponent < -2:
        return None

    if amount >= Decimal("1000000000000"):
        return None

    return amount


# ==========================================
# START
# ==========================================

async def start(update: Update, context: ContextTypes.DEFAULT_TYPE):
    await update.message.reply_text(
        "Halo! Selamat datang di Yudis Finance Bot.\n\n"
        "Bot keuangan pribadi kamu sudah aktif.\n\n"
        "Gunakan /help untuk melihat daftar perintah."
    )


# ==========================================
# HELP
# ==========================================

async def help_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    await update.message.reply_text(
        "📌 MENU YUDIS FINANCE\n\n"
        "/start - Memulai bot\n"
        "/help - Menu bantuan\n"
        "/id - Melihat Telegram User ID\n"
        "/saldo - Melihat saldo keuangan\n"
        "/ringkasan - Ringkasan bulan ini\n"
        "/tabungan - Melihat saldo tabungan\n"
        "/riwayat - Melihat 10 transaksi terbaru\n"
        "/tambahpengeluaran - Catat pengeluaran\n"
        "/tambahpemasukan - Catat pemasukan\n"
        "/hapustransaksi - Menghapus transaksi\n"
        "/edittransaksi - Mengedit transaksi\n"
        "/batal - Membatalkan proses"
    )


# ==========================================
# TELEGRAM ID
# ==========================================

async def get_id(update: Update, context: ContextTypes.DEFAULT_TYPE):
    user = update.effective_user

    await update.message.reply_text(
        f"Telegram User ID kamu:\n{user.id}"
    )


# ==========================================
# CEK SALDO
# ==========================================

async def saldo(update: Update, context: ContextTypes.DEFAULT_TYPE):
    if not check_access(update):
        await update.message.reply_text(
            "⛔ Kamu tidak memiliki akses ke data keuangan."
        )
        return

    db = SessionLocal()

    try:
        transactions = db.query(Transaction).all()
        savings = db.query(SavingsTransaction).all()

        total_income = sum(
            (t.amount for t in transactions if t.type == "income"),
            Decimal("0")
        )

        total_expense = sum(
            (t.amount for t in transactions if t.type == "expense"),
            Decimal("0")
        )

        total_deposit = sum(
            (s.amount for s in savings if s.type == "deposit"),
            Decimal("0")
        )

        total_withdrawal = sum(
            (s.amount for s in savings if s.type == "withdrawal"),
            Decimal("0")
        )

        savings_balance = total_deposit - total_withdrawal

        available_balance = (
            total_income
            - total_expense
            - total_deposit
            + total_withdrawal
        )

        total_finances = available_balance + savings_balance

        message = (
            "💰 SALDO YUDIS FINANCE\n\n"
            f"📈 Total pemasukan: {rupiah(total_income)}\n"
            f"📉 Total pengeluaran: {rupiah(total_expense)}\n\n"
            f"💵 Saldo tersedia: {rupiah(available_balance)}\n"
            f"🐷 Saldo tabungan: {rupiah(savings_balance)}\n"
            "━━━━━━━━━━━━━━\n"
            f"💎 Total keuangan: {rupiah(total_finances)}"
        )

        await update.message.reply_text(message)

    except Exception:
        logger.exception("Gagal mengambil saldo")
        await update.message.reply_text(
            "Terjadi kesalahan saat mengambil data saldo."
        )

    finally:
        db.close()


# ==========================================
# RINGKASAN BULANAN
# ==========================================

async def ringkasan(update: Update, context: ContextTypes.DEFAULT_TYPE):
    if not check_access(update):
        await update.message.reply_text(
            "⛔ Kamu tidak memiliki akses ke data keuangan."
        )
        return

    db = SessionLocal()

    try:
        today = date.today()
        first_day = today.replace(day=1)

        if today.month == 12:
            next_month = date(today.year + 1, 1, 1)
        else:
            next_month = date(today.year, today.month + 1, 1)

        transactions = (
            db.query(Transaction)
            .filter(
                Transaction.transaction_date >= first_day,
                Transaction.transaction_date < next_month,
            )
            .all()
        )

        total_income = sum(
            (t.amount for t in transactions if t.type == "income"),
            Decimal("0")
        )

        total_expense = sum(
            (t.amount for t in transactions if t.type == "expense"),
            Decimal("0")
        )

        difference = total_income - total_expense

        message = (
            f"📊 RINGKASAN {today.strftime('%B %Y').upper()}\n\n"
            f"📈 Pemasukan: {rupiah(total_income)}\n"
            f"📉 Pengeluaran: {rupiah(total_expense)}\n"
            "━━━━━━━━━━━━━━\n"
            f"💰 Selisih: {rupiah(difference)}\n\n"
            f"🧾 Jumlah transaksi: {len(transactions)}"
        )

        await update.message.reply_text(message)

    except Exception:
        logger.exception("Gagal mengambil ringkasan")
        await update.message.reply_text(
            "Terjadi kesalahan saat mengambil ringkasan."
        )

    finally:
        db.close()


# ==========================================
# TABUNGAN
# ==========================================

async def tabungan(update: Update, context: ContextTypes.DEFAULT_TYPE):
    if not check_access(update):
        await update.message.reply_text(
            "⛔ Kamu tidak memiliki akses ke data keuangan."
        )
        return

    db = SessionLocal()

    try:
        savings = db.query(SavingsTransaction).all()

        total_deposit = sum(
            (s.amount for s in savings if s.type == "deposit"),
            Decimal("0")
        )

        total_withdrawal = sum(
            (s.amount for s in savings if s.type == "withdrawal"),
            Decimal("0")
        )

        balance = total_deposit - total_withdrawal

        message = (
            "🐷 TABUNGAN YUDIS FINANCE\n\n"
            f"➕ Total setoran: {rupiah(total_deposit)}\n"
            f"➖ Total penarikan: {rupiah(total_withdrawal)}\n"
            "━━━━━━━━━━━━━━\n"
            f"💰 Saldo tabungan: {rupiah(balance)}\n\n"
            f"🧾 Jumlah aktivitas: {len(savings)}"
        )

        await update.message.reply_text(message)

    except Exception:
        logger.exception("Gagal mengambil tabungan")
        await update.message.reply_text(
            "Terjadi kesalahan saat mengambil data tabungan."
        )

    finally:
        db.close()


# ==========================================
# RIWAYAT TRANSAKSI
# ==========================================

async def riwayat(update: Update, context: ContextTypes.DEFAULT_TYPE):
    if not check_access(update):
        await update.message.reply_text(
            "⛔ Kamu tidak memiliki akses ke data keuangan."
        )
        return

    db = SessionLocal()

    try:
        transactions = (
            db.query(Transaction, Category.name)
            .outerjoin(
                Category,
                Transaction.category_id == Category.id
            )
            .order_by(
                Transaction.transaction_date.desc(),
                Transaction.id.desc()
            )
            .limit(10)
            .all()
        )

        if not transactions:
            await update.message.reply_text(
                "📭 BELUM ADA RIWAYAT TRANSAKSI\n\n"
                "Kamu belum memiliki transaksi yang tercatat."
            )
            return

        message = "📋 10 RIWAYAT TRANSAKSI TERBARU\n\n"

        for index, (transaction, category_name) in enumerate(
            transactions,
            start=1
        ):
            if transaction.type == "income":
                icon = "📈"
                transaction_type = "PEMASUKAN"
                amount_sign = "+"
            else:
                icon = "📉"
                transaction_type = "PENGELUARAN"
                amount_sign = "-"

            category = category_name or "Tanpa kategori"
            description = transaction.description or "-"

            message += (
                f"{index}. {icon} {transaction_type}\n"
                f"   💰 {amount_sign}{rupiah(transaction.amount)}\n"
                f"   📂 {category}\n"
                f"   📝 {description}\n"
                f"   📅 {transaction.transaction_date.strftime('%d-%m-%Y')}\n"
                f"   🆔 ID: {transaction.id}\n\n"
            )

        message += "━━━━━━━━━━━━━━\n"
        message += f"🧾 Total ditampilkan: {len(transactions)} transaksi"

        await update.message.reply_text(message)

    except Exception:
        logger.exception("Gagal mengambil riwayat transaksi")
        await update.message.reply_text(
            "Terjadi kesalahan saat mengambil riwayat transaksi."
        )

    finally:
        db.close()


# ==========================================
# HAPUS TRANSAKSI
# ==========================================

async def start_delete(update: Update, context: ContextTypes.DEFAULT_TYPE):
    if not check_access(update):
        await update.message.reply_text("⛔ Kamu tidak memiliki akses.")
        return ConversationHandler.END

    context.user_data.pop("pending_delete_id", None)

    db = SessionLocal()

    try:
        transactions = (
            db.query(Transaction, Category.name)
            .outerjoin(
                Category,
                Transaction.category_id == Category.id
            )
            .order_by(
                Transaction.transaction_date.desc(),
                Transaction.id.desc()
            )
            .limit(10)
            .all()
        )

        if not transactions:
            await update.message.reply_text(
                "📭 Belum ada transaksi yang bisa dihapus."
            )
            return ConversationHandler.END

        message = "🗑️ PILIH TRANSAKSI YANG INGIN DIHAPUS\n\n"

        for transaction, category_name in transactions:
            if transaction.type == "income":
                icon = "📈"
                transaction_type = "Pemasukan"
            else:
                icon = "📉"
                transaction_type = "Pengeluaran"

            message += (
                f"🆔 ID: {transaction.id}\n"
                f"{icon} {transaction_type}\n"
                f"💰 {rupiah(transaction.amount)}\n"
                f"📂 {category_name or 'Tanpa kategori'}\n"
                f"📅 {transaction.transaction_date.strftime('%d-%m-%Y')}\n\n"
            )

        message += (
            "Kirim ID transaksi yang ingin dihapus.\n\n"
            "Ketik /batal jika ingin membatalkan."
        )

        await update.message.reply_text(message)
        return DELETE_ID

    except Exception:
        logger.exception("Gagal mengambil daftar transaksi")
        await update.message.reply_text(
            "Terjadi kesalahan saat mengambil transaksi."
        )
        return ConversationHandler.END

    finally:
        db.close()


async def get_delete_id(update: Update, context: ContextTypes.DEFAULT_TYPE):
    value = update.message.text.strip()

    if not value.isdigit():
        await update.message.reply_text(
            "ID tidak valid. Masukkan angka ID transaksi."
        )
        return DELETE_ID

    transaction_id = int(value)

    db = SessionLocal()

    try:
        result = (
            db.query(Transaction, Category.name)
            .outerjoin(
                Category,
                Transaction.category_id == Category.id
            )
            .filter(Transaction.id == transaction_id)
            .first()
        )

        if result is None:
            await update.message.reply_text(
                "❌ Transaksi tidak ditemukan.\n"
                "Periksa kembali ID transaksi."
            )
            return DELETE_ID

        transaction, category_name = result

        if transaction.type == "income":
            transaction_type = "📈 Pemasukan"
        else:
            transaction_type = "📉 Pengeluaran"

        context.user_data["pending_delete_id"] = transaction.id

        message = (
            "⚠️ KONFIRMASI HAPUS TRANSAKSI\n\n"
            f"🆔 ID: {transaction.id}\n"
            f"📌 Jenis: {transaction_type}\n"
            f"💰 Nominal: {rupiah(transaction.amount)}\n"
            f"📂 Kategori: {category_name or 'Tanpa kategori'}\n"
            f"📝 Deskripsi: {transaction.description or '-'}\n"
            f"📅 Tanggal: {transaction.transaction_date.strftime('%d-%m-%Y')}\n\n"
            "Apakah kamu yakin ingin menghapus transaksi ini?"
        )

        keyboard = [
            [
                InlineKeyboardButton(
                    "✅ Ya, hapus",
                    callback_data=f"delete_confirm:{transaction.id}"
                ),
                InlineKeyboardButton(
                    "❌ Batal",
                    callback_data=f"delete_cancel:{transaction.id}"
                ),
            ]
        ]

        await update.message.reply_text(
            message,
            reply_markup=InlineKeyboardMarkup(keyboard)
        )

        return DELETE_CONFIRM

    except Exception:
        logger.exception("Gagal memeriksa transaksi")
        await update.message.reply_text(
            "Terjadi kesalahan saat memeriksa transaksi."
        )
        return ConversationHandler.END

    finally:
        db.close()


async def confirm_delete(
    update: Update,
    context: ContextTypes.DEFAULT_TYPE
):
    query = update.callback_query
    await query.answer()

    if not check_access(update):
        await query.edit_message_text(
            "⛔ Kamu tidak memiliki akses ke data keuangan."
        )
        return ConversationHandler.END

    try:
        action, transaction_id_text = query.data.split(":", 1)
        transaction_id = int(transaction_id_text)
    except (ValueError, AttributeError):
        await query.edit_message_text("❌ Permintaan tidak valid.")
        return ConversationHandler.END

    pending_id = context.user_data.get("pending_delete_id")

    if pending_id != transaction_id:
        await query.edit_message_text(
            "⚠️ Permintaan sudah tidak berlaku. "
            "Silakan mulai ulang dengan /hapustransaksi."
        )
        return ConversationHandler.END

    if action == "delete_cancel":
        context.user_data.pop("pending_delete_id", None)

        await query.edit_message_text(
            "❌ Penghapusan transaksi dibatalkan.\n\n"
            "Data transaksi tetap aman."
        )

        return ConversationHandler.END

    if action != "delete_confirm":
        await query.edit_message_text("❌ Aksi tidak dikenali.")
        return ConversationHandler.END

    db = SessionLocal()

    try:
        transaction = db.query(Transaction).filter(
            Transaction.id == transaction_id
        ).first()

        if transaction is None:
            await query.edit_message_text(
                "❌ Transaksi tidak ditemukan atau sudah dihapus."
            )
            return ConversationHandler.END

        db.delete(transaction)
        db.commit()

        await query.edit_message_text(
            "✅ TRANSAKSI BERHASIL DIHAPUS!\n\n"
            f"🆔 ID transaksi: {transaction_id}\n\n"
            "Data transaksi sudah dihapus dari database "
            "Yudis Finance dan tidak akan muncul lagi di website."
        )

    except Exception:
        db.rollback()
        logger.exception("Gagal menghapus transaksi")

        await query.edit_message_text(
            "❌ Gagal menghapus transaksi.\n"
            "Silakan coba kembali."
        )

    finally:
        db.close()
        context.user_data.pop("pending_delete_id", None)

    return ConversationHandler.END


async def cancel_delete(
    update: Update,
    context: ContextTypes.DEFAULT_TYPE
):
    context.user_data.pop("pending_delete_id", None)

    await update.message.reply_text(
        "❌ Proses hapus transaksi dibatalkan.\n"
        "Data transaksi tetap aman."
    )

    return ConversationHandler.END


# ==========================================
# EDIT TRANSAKSI
# ==========================================

async def start_edit(update: Update, context: ContextTypes.DEFAULT_TYPE):
    if not check_access(update):
        await update.message.reply_text("⛔ Kamu tidak memiliki akses.")
        return ConversationHandler.END

    context.user_data.pop("edit_data", None)
    context.user_data.pop("edit_categories", None)

    db = SessionLocal()

    try:
        transactions = (
            db.query(Transaction, Category.name)
            .outerjoin(Category, Transaction.category_id == Category.id)
            .order_by(
                Transaction.transaction_date.desc(),
                Transaction.id.desc()
            )
            .limit(10)
            .all()
        )

        if not transactions:
            await update.message.reply_text(
                "📭 Belum ada transaksi yang bisa diedit."
            )
            return ConversationHandler.END

        message = "✏️ PILIH TRANSAKSI YANG INGIN DIEDIT\n\n"

        for transaction, category_name in transactions:
            transaction_type = (
                "📈 Pemasukan"
                if transaction.type == "income"
                else "📉 Pengeluaran"
            )

            message += (
                f"🆔 ID: {transaction.id}\n"
                f"{transaction_type}\n"
                f"💰 {rupiah(transaction.amount)}\n"
                f"📂 {category_name or 'Tanpa kategori'}\n"
                f"📝 {transaction.description or '-'}\n"
                f"📅 {transaction.transaction_date.strftime('%d-%m-%Y')}\n\n"
            )

        message += (
            "Kirim ID transaksi yang ingin diedit.\n\n"
            "Ketik /batal untuk membatalkan."
        )

        await update.message.reply_text(message)
        return EDIT_ID

    except Exception:
        logger.exception("Gagal mengambil transaksi untuk diedit")
        await update.message.reply_text(
            "❌ Gagal mengambil daftar transaksi."
        )
        return ConversationHandler.END

    finally:
        db.close()


async def get_edit_id(update: Update, context: ContextTypes.DEFAULT_TYPE):
    value = update.message.text.strip()

    if not value.isdigit():
        await update.message.reply_text(
            "ID tidak valid. Masukkan angka ID transaksi."
        )
        return EDIT_ID

    transaction_id = int(value)
    db = SessionLocal()

    try:
        result = (
            db.query(Transaction, Category.name)
            .outerjoin(Category, Transaction.category_id == Category.id)
            .filter(Transaction.id == transaction_id)
            .first()
        )

        if result is None:
            await update.message.reply_text(
                "❌ Transaksi tidak ditemukan. Coba masukkan ID lain."
            )
            return EDIT_ID

        transaction, category_name = result

        context.user_data["edit_data"] = {
            "transaction_id": transaction.id,
            "type": transaction.type,
        }

        message = (
            "✏️ TRANSAKSI DIPILIH\n\n"
            f"🆔 ID: {transaction.id}\n"
            f"💰 Nominal: {rupiah(transaction.amount)}\n"
            f"📂 Kategori: {category_name or 'Tanpa kategori'}\n"
            f"📝 Deskripsi: {transaction.description or '-'}\n"
            f"📅 Tanggal: {transaction.transaction_date.strftime('%d-%m-%Y')}\n\n"
            "Pilih bagian yang ingin diubah:"
        )

        keyboard = [
            [
                InlineKeyboardButton(
                    "💰 Nominal",
                    callback_data="edit_field:amount"
                ),
                InlineKeyboardButton(
                    "📂 Kategori",
                    callback_data="edit_field:category"
                ),
            ],
            [
                InlineKeyboardButton(
                    "📝 Deskripsi",
                    callback_data="edit_field:description"
                ),
                InlineKeyboardButton(
                    "📅 Tanggal",
                    callback_data="edit_field:date"
                ),
            ],
        ]

        await update.message.reply_text(
            message,
            reply_markup=InlineKeyboardMarkup(keyboard)
        )

        return EDIT_FIELD

    except Exception:
        logger.exception("Gagal memeriksa transaksi untuk diedit")
        await update.message.reply_text(
            "❌ Terjadi kesalahan saat memeriksa transaksi."
        )
        return ConversationHandler.END

    finally:
        db.close()


async def choose_edit_field(
    update: Update,
    context: ContextTypes.DEFAULT_TYPE
):
    query = update.callback_query
    await query.answer()

    if not check_access(update):
        await query.edit_message_text("⛔ Kamu tidak memiliki akses.")
        return ConversationHandler.END

    edit_data = context.user_data.get("edit_data")

    if not edit_data:
        await query.edit_message_text(
            "⚠️ Sesi edit tidak ditemukan. Mulai ulang dengan /edittransaksi."
        )
        return ConversationHandler.END

    field = query.data.split(":", 1)[1]

    if field not in ["amount", "category", "description", "date"]:
        await query.edit_message_text("❌ Pilihan tidak valid.")
        return ConversationHandler.END

    edit_data["field"] = field

    if field == "amount":
        await query.edit_message_text(
            "💰 MASUKKAN NOMINAL BARU\n\n"
            "Contoh: 50000 atau 50.000"
        )

    elif field == "description":
        await query.edit_message_text(
            "📝 MASUKKAN DESKRIPSI BARU\n\n"
            "Kirim tanda - jika ingin mengosongkan deskripsi.\n"
            "Maksimal 500 karakter."
        )

    elif field == "date":
        await query.edit_message_text(
            "📅 MASUKKAN TANGGAL BARU\n\n"
            "Format: DD-MM-YYYY\n"
            "Contoh: 01-12-2026\n"
            "Ketik 'hari ini' untuk tanggal sekarang."
        )

    elif field == "category":
        db = SessionLocal()

        try:
            categories = (
                db.query(Category)
                .filter(
                    Category.type == edit_data["type"],
                    Category.is_active == True
                )
                .order_by(Category.name)
                .all()
            )

            if not categories:
                await query.edit_message_text(
                    "❌ Tidak ada kategori aktif untuk transaksi ini."
                )
                return ConversationHandler.END

            context.user_data["edit_categories"] = [
                {"id": c.id, "name": c.name}
                for c in categories
            ]

            message = "📂 PILIH KATEGORI BARU\n\n"

            for index, category in enumerate(categories, start=1):
                message += f"{index}. {category.name}\n"

            message += "\nKirim nomor kategori yang dipilih."

            await query.edit_message_text(message)

        except Exception:
            logger.exception("Gagal mengambil kategori edit")
            await query.edit_message_text(
                "❌ Gagal mengambil daftar kategori."
            )
            return ConversationHandler.END

        finally:
            db.close()

    return EDIT_VALUE


async def get_edit_value(
    update: Update,
    context: ContextTypes.DEFAULT_TYPE
):
    edit_data = context.user_data.get("edit_data")

    if not edit_data:
        await update.message.reply_text(
            "⚠️ Sesi edit tidak ditemukan. Mulai ulang dengan /edittransaksi."
        )
        return ConversationHandler.END

    field = edit_data.get("field")
    value = update.message.text.strip()

    if field == "amount":
        new_value = parse_amount(value)

        if new_value is None:
            await update.message.reply_text(
                "❌ Nominal tidak valid.\n"
                "Contoh: 50000 atau 50.000"
            )
            return EDIT_VALUE

        edit_data["new_value"] = new_value
        display_value = rupiah(new_value)

    elif field == "description":
        new_value = None if value == "-" else value

        if new_value and len(new_value) > 500:
            await update.message.reply_text(
                "Deskripsi maksimal 500 karakter."
            )
            return EDIT_VALUE

        edit_data["new_value"] = new_value
        display_value = new_value or "-"

    elif field == "date":
        if value.lower() in ["hari ini", "today"]:
            new_value = date.today()
        else:
            try:
                new_value = datetime.strptime(
                    value, "%d-%m-%Y"
                ).date()
            except ValueError:
                await update.message.reply_text(
                    "❌ Format tanggal tidak valid.\n"
                    "Gunakan DD-MM-YYYY atau 'hari ini'."
                )
                return EDIT_VALUE

        edit_data["new_value"] = new_value
        display_value = new_value.strftime("%d-%m-%Y")

    elif field == "category":
        categories = context.user_data.get("edit_categories", [])

        if not value.isdigit() or not (
            1 <= int(value) <= len(categories)
        ):
            await update.message.reply_text(
                "❌ Nomor kategori tidak valid. Coba lagi."
            )
            return EDIT_VALUE

        selected = categories[int(value) - 1]

        edit_data["new_value"] = selected["id"]
        edit_data["new_category_name"] = selected["name"]
        display_value = selected["name"]

    else:
        await update.message.reply_text(
            "❌ Bagian yang diedit tidak dikenali."
        )
        return ConversationHandler.END

    field_names = {
        "amount": "Nominal",
        "category": "Kategori",
        "description": "Deskripsi",
        "date": "Tanggal",
    }

    edit_data["display_value"] = display_value

    keyboard = [
        [
            InlineKeyboardButton(
                "✅ Ya, simpan",
                callback_data="edit_confirm:yes"
            ),
            InlineKeyboardButton(
                "❌ Batal",
                callback_data="edit_confirm:no"
            ),
        ]
    ]

    await update.message.reply_text(
        "⚠️ KONFIRMASI PERUBAHAN\n\n"
        f"🆔 ID transaksi: {edit_data['transaction_id']}\n"
        f"✏️ Bagian: {field_names[field]}\n"
        f"🆕 Nilai baru: {display_value}\n\n"
        "Apakah kamu yakin ingin menyimpan perubahan ini?",
        reply_markup=InlineKeyboardMarkup(keyboard)
    )

    return EDIT_CONFIRM


async def confirm_edit(
    update: Update,
    context: ContextTypes.DEFAULT_TYPE
):
    query = update.callback_query
    await query.answer()

    if not check_access(update):
        await query.edit_message_text("⛔ Kamu tidak memiliki akses.")
        return ConversationHandler.END

    edit_data = context.user_data.get("edit_data")

    if not edit_data or "new_value" not in edit_data:
        await query.edit_message_text(
            "⚠️ Data perubahan tidak ditemukan. Silakan mulai ulang."
        )
        return ConversationHandler.END

    action = query.data.split(":", 1)[1]

    if action == "no":
        context.user_data.pop("edit_data", None)
        context.user_data.pop("edit_categories", None)

        await query.edit_message_text(
            "❌ Perubahan dibatalkan.\n\n"
            "Data transaksi tetap seperti semula."
        )
        return ConversationHandler.END

    if action != "yes":
        await query.edit_message_text("❌ Aksi tidak dikenali.")
        return ConversationHandler.END

    db = SessionLocal()

    try:
        transaction = (
            db.query(Transaction)
            .filter(
                Transaction.id == edit_data["transaction_id"]
            )
            .first()
        )

        if transaction is None:
            await query.edit_message_text(
                "❌ Transaksi tidak ditemukan atau sudah dihapus."
            )
            return ConversationHandler.END

        field = edit_data["field"]
        new_value = edit_data["new_value"]

        if field == "category":
            category = (
                db.query(Category)
                .filter(
                    Category.id == new_value,
                    Category.type == transaction.type,
                    Category.is_active == True
                )
                .first()
            )

            if category is None:
                await query.edit_message_text(
                    "❌ Kategori sudah tidak aktif atau tidak ditemukan."
                )
                return ConversationHandler.END

            transaction.category_id = category.id

        elif field == "amount":
            transaction.amount = new_value

        elif field == "description":
            transaction.description = new_value

        elif field == "date":
            transaction.transaction_date = new_value

        db.commit()

        await query.edit_message_text(
            "✅ TRANSAKSI BERHASIL DIPERBARUI!\n\n"
            f"🆔 ID transaksi: {transaction.id}\n"
            f"✏️ Bagian diubah: {field}\n"
            f"🆕 Nilai baru: {edit_data['display_value']}\n\n"
            "Perubahan sudah tersimpan di database "
            "dan akan tampil di website Yudis Finance."
        )

    except Exception:
        db.rollback()
        logger.exception("Gagal mengedit transaksi")

        await query.edit_message_text(
            "❌ Gagal memperbarui transaksi.\n"
            "Silakan coba kembali."
        )

    finally:
        db.close()
        context.user_data.pop("edit_data", None)
        context.user_data.pop("edit_categories", None)

    return ConversationHandler.END


async def cancel_edit(
    update: Update,
    context: ContextTypes.DEFAULT_TYPE
):
    context.user_data.pop("edit_data", None)
    context.user_data.pop("edit_categories", None)

    await update.message.reply_text(
        "❌ Proses edit transaksi dibatalkan.\n"
        "Data transaksi tetap aman."
    )

    return ConversationHandler.END


# ==========================================
# TAMBAH PENGELUARAN
# ==========================================

async def start_expense(update: Update, context: ContextTypes.DEFAULT_TYPE):
    if not check_access(update):
        await update.message.reply_text("⛔ Kamu tidak memiliki akses.")
        return ConversationHandler.END

    context.user_data.pop("expense_data", None)

    await update.message.reply_text(
        "💸 TAMBAH PENGELUARAN\n\n"
        "Masukkan nominal pengeluaran.\n"
        "Contoh: 20000 atau 20.000\n\n"
        "Ketik /batal untuk membatalkan."
    )

    return AMOUNT


async def get_expense_amount(update: Update, context: ContextTypes.DEFAULT_TYPE):
    amount = parse_amount(update.message.text)

    if amount is None:
        await update.message.reply_text(
            "Nominal tidak valid. Contoh: 20000 atau 20.000"
        )
        return AMOUNT

    context.user_data["expense_data"] = {"amount": amount}

    db = SessionLocal()

    try:
        categories = (
            db.query(Category)
            .filter(
                Category.type == "expense",
                Category.is_active == True
            )
            .order_by(Category.name)
            .all()
        )

        if not categories:
            await update.message.reply_text(
                "Belum ada kategori pengeluaran aktif."
            )
            return ConversationHandler.END

        context.user_data["expense_categories"] = [
            {"id": c.id, "name": c.name} for c in categories
        ]

        message = "📂 PILIH KATEGORI PENGELUARAN\n\n"

        for index, category in enumerate(categories, start=1):
            message += f"{index}. {category.name}\n"

        message += "\nKirim nomor kategori yang kamu pilih."

        await update.message.reply_text(message)
        return CATEGORY

    except Exception:
        logger.exception("Gagal mengambil kategori pengeluaran")
        await update.message.reply_text("Gagal mengambil kategori.")
        return ConversationHandler.END

    finally:
        db.close()


async def get_expense_category(update: Update, context: ContextTypes.DEFAULT_TYPE):
    value = update.message.text.strip()
    categories = context.user_data.get("expense_categories", [])

    if not value.isdigit() or not (1 <= int(value) <= len(categories)):
        await update.message.reply_text("Nomor kategori tidak valid. Coba lagi.")
        return CATEGORY

    selected = categories[int(value) - 1]

    context.user_data["expense_data"]["category_id"] = selected["id"]
    context.user_data["expense_data"]["category_name"] = selected["name"]

    await update.message.reply_text(
        f"✅ Kategori: {selected['name']}\n\n"
        "Masukkan deskripsi pengeluaran.\n"
        "Kirim tanda - jika tidak ingin mengisi deskripsi."
    )

    return DESCRIPTION


async def get_expense_description(update: Update, context: ContextTypes.DEFAULT_TYPE):
    description = update.message.text.strip()

    if description == "-":
        description = None

    if description and len(description) > 500:
        await update.message.reply_text("Deskripsi maksimal 500 karakter.")
        return DESCRIPTION

    context.user_data["expense_data"]["description"] = description

    await update.message.reply_text(
        "📅 Masukkan tanggal transaksi.\n"
        "Format: DD-MM-YYYY\n"
        "Contoh: 01-12-2026\n"
        "Ketik 'hari ini' untuk tanggal sekarang."
    )

    return TRANSACTION_DATE


async def save_expense(update: Update, context: ContextTypes.DEFAULT_TYPE):
    value = update.message.text.strip().lower()

    if value in ["hari ini", "today"]:
        transaction_date = date.today()
    else:
        try:
            transaction_date = datetime.strptime(value, "%d-%m-%Y").date()
        except ValueError:
            await update.message.reply_text(
                "Format tanggal tidak valid. Gunakan DD-MM-YYYY atau 'hari ini'."
            )
            return TRANSACTION_DATE

    data = context.user_data.get("expense_data")

    if not data:
        await update.message.reply_text("Data transaksi tidak ditemukan.")
        return ConversationHandler.END

    db = SessionLocal()

    try:
        category = db.query(Category).filter(
            Category.id == data["category_id"],
            Category.type == "expense",
            Category.is_active == True
        ).first()

        if category is None:
            await update.message.reply_text("Kategori tidak aktif atau tidak ditemukan.")
            return ConversationHandler.END

        transaction = Transaction(
            type="expense",
            amount=data["amount"],
            category_id=category.id,
            description=data.get("description"),
            transaction_date=transaction_date,
            source="telegram"
        )

        db.add(transaction)
        db.commit()
        db.refresh(transaction)

        await update.message.reply_text(
            "✅ PENGELUARAN BERHASIL DISIMPAN!\n\n"
            f"💰 Nominal: {rupiah(transaction.amount)}\n"
            f"📂 Kategori: {category.name}\n"
            f"📝 Deskripsi: {transaction.description or '-'}\n"
            f"📅 Tanggal: {transaction.transaction_date.strftime('%d-%m-%Y')}\n"
            f"🆔 ID Transaksi: {transaction.id}\n\n"
            "Data sudah tersimpan ke Yudis Finance."
        )

    except Exception:
        db.rollback()
        logger.exception("Gagal menyimpan pengeluaran")
        await update.message.reply_text("❌ Gagal menyimpan pengeluaran.")

    finally:
        db.close()
        context.user_data.pop("expense_data", None)
        context.user_data.pop("expense_categories", None)

    return ConversationHandler.END


# ==========================================
# TAMBAH PEMASUKAN
# ==========================================

async def start_income(update: Update, context: ContextTypes.DEFAULT_TYPE):
    if not check_access(update):
        await update.message.reply_text("⛔ Kamu tidak memiliki akses.")
        return ConversationHandler.END

    context.user_data.pop("income_data", None)

    await update.message.reply_text(
        "💰 TAMBAH PEMASUKAN\n\n"
        "Masukkan nominal pemasukan.\n"
        "Contoh: 500000 atau 500.000\n\n"
        "Ketik /batal untuk membatalkan."
    )

    return INCOME_AMOUNT


async def get_income_amount(update: Update, context: ContextTypes.DEFAULT_TYPE):
    amount = parse_amount(update.message.text)

    if amount is None:
        await update.message.reply_text(
            "Nominal tidak valid. Contoh: 500000 atau 500.000"
        )
        return INCOME_AMOUNT

    context.user_data["income_data"] = {"amount": amount}

    db = SessionLocal()

    try:
        categories = (
            db.query(Category)
            .filter(
                Category.type == "income",
                Category.is_active == True
            )
            .order_by(Category.name)
            .all()
        )

        if not categories:
            await update.message.reply_text(
                "Belum ada kategori pemasukan aktif."
            )
            return ConversationHandler.END

        context.user_data["income_categories"] = [
            {"id": c.id, "name": c.name} for c in categories
        ]

        message = "📂 PILIH KATEGORI PEMASUKAN\n\n"

        for index, category in enumerate(categories, start=1):
            message += f"{index}. {category.name}\n"

        message += "\nKirim nomor kategori yang kamu pilih."

        await update.message.reply_text(message)
        return INCOME_CATEGORY

    except Exception:
        logger.exception("Gagal mengambil kategori pemasukan")
        await update.message.reply_text("Gagal mengambil kategori.")
        return ConversationHandler.END

    finally:
        db.close()


async def get_income_category(update: Update, context: ContextTypes.DEFAULT_TYPE):
    value = update.message.text.strip()
    categories = context.user_data.get("income_categories", [])

    if not value.isdigit() or not (1 <= int(value) <= len(categories)):
        await update.message.reply_text("Nomor kategori tidak valid. Coba lagi.")
        return INCOME_CATEGORY

    selected = categories[int(value) - 1]

    context.user_data["income_data"]["category_id"] = selected["id"]
    context.user_data["income_data"]["category_name"] = selected["name"]

    await update.message.reply_text(
        f"✅ Kategori: {selected['name']}\n\n"
        "Masukkan deskripsi pemasukan.\n"
        "Kirim tanda - jika tidak ingin mengisi deskripsi."
    )

    return INCOME_DESCRIPTION


async def get_income_description(update: Update, context: ContextTypes.DEFAULT_TYPE):
    description = update.message.text.strip()

    if description == "-":
        description = None

    if description and len(description) > 500:
        await update.message.reply_text("Deskripsi maksimal 500 karakter.")
        return INCOME_DESCRIPTION

    context.user_data["income_data"]["description"] = description

    await update.message.reply_text(
        "📅 Masukkan tanggal pemasukan.\n"
        "Format: DD-MM-YYYY\n"
        "Contoh: 01-12-2026\n"
        "Ketik 'hari ini' untuk tanggal sekarang."
    )

    return INCOME_DATE


async def save_income(update: Update, context: ContextTypes.DEFAULT_TYPE):
    value = update.message.text.strip().lower()

    if value in ["hari ini", "today"]:
        transaction_date = date.today()
    else:
        try:
            transaction_date = datetime.strptime(value, "%d-%m-%Y").date()
        except ValueError:
            await update.message.reply_text(
                "Format tanggal tidak valid. Gunakan DD-MM-YYYY atau 'hari ini'."
            )
            return INCOME_DATE

    data = context.user_data.get("income_data")

    if not data:
        await update.message.reply_text("Data pemasukan tidak ditemukan.")
        return ConversationHandler.END

    db = SessionLocal()

    try:
        category = db.query(Category).filter(
            Category.id == data["category_id"],
            Category.type == "income",
            Category.is_active == True
        ).first()

        if category is None:
            await update.message.reply_text("Kategori tidak aktif atau tidak ditemukan.")
            return ConversationHandler.END

        transaction = Transaction(
            type="income",
            amount=data["amount"],
            category_id=category.id,
            description=data.get("description"),
            transaction_date=transaction_date,
            source="telegram"
        )

        db.add(transaction)
        db.commit()
        db.refresh(transaction)

        await update.message.reply_text(
            "✅ PEMASUKAN BERHASIL DISIMPAN!\n\n"
            f"💰 Nominal: {rupiah(transaction.amount)}\n"
            f"📂 Kategori: {category.name}\n"
            f"📝 Deskripsi: {transaction.description or '-'}\n"
            f"📅 Tanggal: {transaction.transaction_date.strftime('%d-%m-%Y')}\n"
            f"🆔 ID Transaksi: {transaction.id}\n\n"
            "Data sudah tersimpan ke Yudis Finance."
        )

    except Exception:
        db.rollback()
        logger.exception("Gagal menyimpan pemasukan")
        await update.message.reply_text("❌ Gagal menyimpan pemasukan.")

    finally:
        db.close()
        context.user_data.pop("income_data", None)
        context.user_data.pop("income_categories", None)

    return ConversationHandler.END


# ==========================================
# BATALKAN INPUT
# ==========================================

async def cancel_expense(update: Update, context: ContextTypes.DEFAULT_TYPE):
    context.user_data.pop("expense_data", None)
    context.user_data.pop("expense_categories", None)

    await update.message.reply_text(
        "❌ Proses tambah pengeluaran dibatalkan."
    )

    return ConversationHandler.END


async def cancel_income(update: Update, context: ContextTypes.DEFAULT_TYPE):
    context.user_data.pop("income_data", None)
    context.user_data.pop("income_categories", None)

    await update.message.reply_text(
        "❌ Proses tambah pemasukan dibatalkan."
    )

    return ConversationHandler.END


# ==========================================
# MAIN
# ==========================================

def main():
    if not TOKEN:
        raise RuntimeError(
            "TELEGRAM_BOT_TOKEN belum diatur di backend/.env"
        )

    application = Application.builder().token(TOKEN).build()

    # Percakapan pengeluaran
    expense_conversation = ConversationHandler(
        entry_points=[
            CommandHandler("tambahpengeluaran", start_expense)
        ],
        states={
            AMOUNT: [
                MessageHandler(filters.TEXT & ~filters.COMMAND, get_expense_amount)
            ],
            CATEGORY: [
                MessageHandler(filters.TEXT & ~filters.COMMAND, get_expense_category)
            ],
            DESCRIPTION: [
                MessageHandler(filters.TEXT & ~filters.COMMAND, get_expense_description)
            ],
            TRANSACTION_DATE: [
                MessageHandler(filters.TEXT & ~filters.COMMAND, save_expense)
            ],
        },
        fallbacks=[
            CommandHandler("batal", cancel_expense)
        ],
    )

    # Percakapan pemasukan
    income_conversation = ConversationHandler(
        entry_points=[
            CommandHandler("tambahpemasukan", start_income)
        ],
        states={
            INCOME_AMOUNT: [
                MessageHandler(filters.TEXT & ~filters.COMMAND, get_income_amount)
            ],
            INCOME_CATEGORY: [
                MessageHandler(filters.TEXT & ~filters.COMMAND, get_income_category)
            ],
            INCOME_DESCRIPTION: [
                MessageHandler(filters.TEXT & ~filters.COMMAND, get_income_description)
            ],
            INCOME_DATE: [
                MessageHandler(filters.TEXT & ~filters.COMMAND, save_income)
            ],
        },
        fallbacks=[
            CommandHandler("batal", cancel_income)
        ],
    )

    # Percakapan hapus transaksi
    delete_conversation = ConversationHandler(
        entry_points=[
            CommandHandler("hapustransaksi", start_delete)
        ],
        states={
            DELETE_ID: [
                MessageHandler(filters.TEXT & ~filters.COMMAND, get_delete_id)
            ],
            DELETE_CONFIRM: [
                CallbackQueryHandler(
                    confirm_delete,
                    pattern=r"^delete_(confirm|cancel):\d+$"
                )
            ],
        },
        fallbacks=[
            CommandHandler("batal", cancel_delete)
        ],
    )

    # Percakapan edit transaksi
    edit_conversation = ConversationHandler(
        entry_points=[
            CommandHandler("edittransaksi", start_edit)
        ],
        states={
            EDIT_ID: [
                MessageHandler(
                    filters.TEXT & ~filters.COMMAND,
                    get_edit_id
                )
            ],
            EDIT_FIELD: [
                CallbackQueryHandler(
                    choose_edit_field,
                    pattern=r"^edit_field:(amount|category|description|date)$"
                )
            ],
            EDIT_VALUE: [
                MessageHandler(
                    filters.TEXT & ~filters.COMMAND,
                    get_edit_value
                )
            ],
            EDIT_CONFIRM: [
                CallbackQueryHandler(
                    confirm_edit,
                    pattern=r"^edit_confirm:(yes|no)$"
                )
            ],
        },
        fallbacks=[
            CommandHandler("batal", cancel_edit)
        ],
    )

    application.add_handler(expense_conversation)
    application.add_handler(income_conversation)
    application.add_handler(delete_conversation)
    application.add_handler(edit_conversation)

    application.add_handler(CommandHandler("start", start))
    application.add_handler(CommandHandler("help", help_command))
    application.add_handler(CommandHandler("id", get_id))
    application.add_handler(CommandHandler("saldo", saldo))
    application.add_handler(CommandHandler("ringkasan", ringkasan))
    application.add_handler(CommandHandler("tabungan", tabungan))
    application.add_handler(CommandHandler("riwayat", riwayat))

    print("Yudis Finance Telegram Bot sedang berjalan...")

    application.run_polling()


if __name__ == "__main__":
    main()

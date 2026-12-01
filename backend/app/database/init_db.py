
from sqlalchemy.orm import Session

from app.database.base import Base
from app.database.connection import engine
from app.models import Category


# Membuat seluruh tabel berdasarkan model
Base.metadata.create_all(bind=engine)


# Kategori bawaan Yudis Finance
default_categories = [
    # Kategori pengeluaran
    ("Makanan & Minuman", "expense"),
    ("Jajan/Kopi", "expense"),
    ("Transportasi", "expense"),
    ("Belanja", "expense"),
    ("Pendidikan", "expense"),
    ("Pulsa & Internet", "expense"),
    ("Hiburan", "expense"),
    ("Kesehatan", "expense"),
    ("Lain-lain", "expense"),

    # Kategori pemasukan
    ("Uang Saku", "income"),
    ("Hasil Jualan", "income"),
    ("Hadiah", "income"),
    ("Penghasilan Lain", "income"),
]


# Memasukkan kategori bawaan jika belum tersedia
with Session(engine) as session:
    for name, category_type in default_categories:
        existing_category = session.query(Category).filter_by(
            name=name,
            type=category_type,
        ).first()

        if existing_category is None:
            session.add(
                Category(
                    name=name,
                    type=category_type,
                )
            )

    session.commit()


print("Database berhasil disiapkan!")
print("Tabel berhasil dibuat.")
print("Kategori bawaan berhasil ditambahkan.")

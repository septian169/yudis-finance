
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.category import Category


router = APIRouter(
    prefix="/categories",
    tags=["Categories"]
)


# ==============================
# REQUEST SCHEMAS
# ==============================

class CategoryCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    type: str


class CategoryUpdate(BaseModel):
    name: str = Field(min_length=1, max_length=100)


# ==============================
# GET ALL CATEGORIES
# ==============================

@router.get("")
def get_categories(
    type: str | None = None,
    db: Session = Depends(get_db)
):
    query = db.query(Category).filter(
        Category.is_active == True
    )

    if type:
        if type not in ["income", "expense"]:
            raise HTTPException(
                status_code=400,
                detail="Tipe kategori harus income atau expense."
            )

        query = query.filter(Category.type == type)

    categories = query.order_by(
        Category.type,
        Category.name
    ).all()

    return [
        {
            "id": category.id,
            "name": category.name,
            "type": category.type,
            "is_active": category.is_active
        }
        for category in categories
    ]


# ==============================
# CREATE CATEGORY
# ==============================

@router.post("")
def create_category(
    payload: CategoryCreate,
    db: Session = Depends(get_db)
):
    name = payload.name.strip()

    if not name:
        raise HTTPException(
            status_code=400,
            detail="Nama kategori tidak boleh kosong."
        )

    if payload.type not in ["income", "expense"]:
        raise HTTPException(
            status_code=400,
            detail="Tipe kategori harus income atau expense."
        )

    existing_category = db.query(Category).filter(
        Category.name.ilike(name),
        Category.type == payload.type
    ).first()

    if existing_category:
        if existing_category.is_active:
            raise HTTPException(
                status_code=400,
                detail="Kategori dengan nama tersebut sudah ada."
            )

        existing_category.is_active = True
        db.commit()
        db.refresh(existing_category)

        return {
            "message": "Kategori berhasil diaktifkan kembali.",
            "id": existing_category.id,
            "name": existing_category.name,
            "type": existing_category.type,
            "is_active": existing_category.is_active
        }

    category = Category(
        name=name,
        type=payload.type,
        is_active=True
    )

    db.add(category)
    db.commit()
    db.refresh(category)

    return {
        "message": "Kategori berhasil ditambahkan.",
        "id": category.id,
        "name": category.name,
        "type": category.type,
        "is_active": category.is_active
    }


# ==============================
# UPDATE CATEGORY
# ==============================

@router.put("/{category_id}")
def update_category(
    category_id: int,
    payload: CategoryUpdate,
    db: Session = Depends(get_db)
):
    category = db.query(Category).filter(
        Category.id == category_id,
        Category.is_active == True
    ).first()

    if not category:
        raise HTTPException(
            status_code=404,
            detail="Kategori tidak ditemukan."
        )

    name = payload.name.strip()

    if not name:
        raise HTTPException(
            status_code=400,
            detail="Nama kategori tidak boleh kosong."
        )

    duplicate = db.query(Category).filter(
        Category.name.ilike(name),
        Category.type == category.type,
        Category.id != category_id
    ).first()

    if duplicate:
        raise HTTPException(
            status_code=400,
            detail="Nama kategori tersebut sudah digunakan."
        )

    category.name = name

    db.commit()
    db.refresh(category)

    return {
        "message": "Kategori berhasil diperbarui.",
        "id": category.id,
        "name": category.name,
        "type": category.type,
        "is_active": category.is_active
    }


# ==============================
# DELETE CATEGORY
# ==============================

@router.delete("/{category_id}")
def delete_category(
    category_id: int,
    db: Session = Depends(get_db)
):
    category = db.query(Category).filter(
        Category.id == category_id,
        Category.is_active == True
    ).first()

    if not category:
        raise HTTPException(
            status_code=404,
            detail="Kategori tidak ditemukan."
        )

    category.is_active = False

    db.commit()

    return {
        "message": "Kategori berhasil dihapus."
    }

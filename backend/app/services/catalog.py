"""Category and product rules (FR-04 to FR-06, FR-11)."""

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models import Category, Product
from app.schemas.catalog import ProductCreate, ProductUpdate
from app.services.errors import ConflictError, NotFoundError, ValidationError

# Product filter values accepted by list_products.
STOCK_STATUS_VALUES = ("all", "safe", "low", "empty")


def list_categories(db: Session) -> list[Category]:
    """Return every category, ordered by name."""
    return list(db.scalars(select(Category).order_by(Category.name)))


def create_category(db: Session, name: str) -> Category:
    """Create a category. Names are unique (FR-05)."""
    name = name.strip()
    existing = db.scalar(select(Category).where(Category.name == name))
    if existing is not None:
        raise ConflictError(f"Kategori {name} sudah ada.")
    category = Category(name=name)
    db.add(category)
    db.flush()
    return category


def update_category(db: Session, category_id: int, name: str) -> Category:
    """Rename a category (FR-05)."""
    category = db.get(Category, category_id)
    if category is None:
        raise NotFoundError("Kategori tidak ditemukan.")
    name = name.strip()
    clash = db.scalar(select(Category).where(Category.name == name, Category.id != category_id))
    if clash is not None:
        raise ConflictError(f"Kategori {name} sudah ada.")
    category.name = name
    db.flush()
    return category


def delete_category(db: Session, category_id: int) -> None:
    """Delete a category that no product uses (FR-05)."""
    category = db.get(Category, category_id)
    if category is None:
        raise NotFoundError("Kategori tidak ditemukan.")
    in_use = db.scalar(select(Product.id).where(Product.category_id == category_id).limit(1))
    if in_use is not None:
        raise ConflictError(
            "Kategori masih dipakai oleh produk. Pindahkan produk tersebut lebih dahulu."
        )
    db.delete(category)
    db.flush()


def is_low_stock(product: Product) -> bool:
    """Flag a product at or below its minimum stock (FR-11)."""
    return product.stock <= product.min_stock


def list_products(
    db: Session,
    *,
    search: str | None = None,
    category_id: int | None = None,
    stock_status: str = "all",
    include_inactive: bool = True,
) -> list[Product]:
    """Search and filter products by name, SKU, category and stock status (FR-06)."""
    if stock_status not in STOCK_STATUS_VALUES:
        raise ValidationError(
            f"Status stok tidak dikenal. Pilihan: {', '.join(STOCK_STATUS_VALUES)}."
        )

    # Eager load the category, which every row renders.
    query = select(Product).options(selectinload(Product.category))

    if search:
        pattern = f"%{search.strip()}%"
        query = query.where(Product.name.ilike(pattern) | Product.sku.ilike(pattern))
    if category_id is not None:
        query = query.where(Product.category_id == category_id)
    if not include_inactive:
        query = query.where(Product.is_active.is_(True))

    if stock_status == "empty":
        query = query.where(Product.stock == 0)
    elif stock_status == "low":
        # At or below minimum but not yet empty, so "low" and "empty" stay distinct.
        query = query.where(Product.stock <= Product.min_stock, Product.stock > 0)
    elif stock_status == "safe":
        query = query.where(Product.stock > Product.min_stock)

    return list(db.scalars(query.order_by(Product.name)))


def get_product(db: Session, product_id: int) -> Product:
    """Fetch one product or raise NotFoundError."""
    product = db.get(Product, product_id)
    if product is None:
        raise NotFoundError("Produk tidak ditemukan.")
    return product


def _check_category(db: Session, category_id: int | None) -> None:
    """Reject a category id that does not exist."""
    if category_id is None:
        return
    if db.get(Category, category_id) is None:
        raise ValidationError("Kategori tidak ditemukan.")


def create_product(db: Session, payload: ProductCreate) -> Product:
    """Create a product (FR-04).

    New products start at zero stock. Stock only ever arrives through the stock
    endpoints, so every unit on hand has a movement row explaining it (FR-10).
    """
    sku = payload.sku.strip()
    existing = db.scalar(select(Product).where(Product.sku == sku))
    if existing is not None:
        raise ConflictError(f"SKU {sku} sudah dipakai produk lain.")
    _check_category(db, payload.category_id)

    product = Product(
        sku=sku,
        name=payload.name.strip(),
        category_id=payload.category_id,
        price=payload.price,
        cost=payload.cost,
        unit=payload.unit.strip(),
        stock=0,
        min_stock=payload.min_stock,
        is_active=payload.is_active,
    )
    db.add(product)
    db.flush()
    return product


def update_product(db: Session, product_id: int, payload: ProductUpdate) -> Product:
    """Change a product, including deactivating it (FR-04)."""
    product = get_product(db, product_id)
    data = payload.model_dump(exclude_unset=True)

    if "sku" in data and data["sku"] is not None:
        sku = data["sku"].strip()
        clash = db.scalar(select(Product).where(Product.sku == sku, Product.id != product_id))
        if clash is not None:
            raise ConflictError(f"SKU {sku} sudah dipakai produk lain.")
        data["sku"] = sku
    if "category_id" in data:
        _check_category(db, data["category_id"])
    for field in ("name", "unit"):
        if data.get(field) is not None:
            data[field] = data[field].strip()

    for field, value in data.items():
        setattr(product, field, value)
    db.flush()
    return product


def low_stock_products(db: Session) -> list[Product]:
    """Active products at or below their minimum stock (FR-11, FR-19)."""
    query = (
        select(Product)
        .options(selectinload(Product.category))
        .where(Product.is_active.is_(True), Product.stock <= Product.min_stock)
        .order_by(Product.stock, Product.name)
    )
    return list(db.scalars(query))

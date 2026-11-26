"""Stock rules (FR-07, FR-08, FR-09, FR-10).

Every change to Product.stock in the whole application goes through
apply_movement, so no quantity can change without an audit row.
"""

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models import MovementType, Product, StockMovement
from app.schemas.stock import StockAdjustIn, StockInIn
from app.services.catalog import get_product
from app.services.errors import ValidationError


def lock_product(db: Session, product_id: int) -> Product:
    """Load a product with a row lock held until the transaction ends.

    Without the lock, two concurrent sales could both read the same stock and
    each believe there is enough, which is how stock goes negative.
    """
    product = db.scalar(select(Product).where(Product.id == product_id).with_for_update())
    if product is None:
        from app.services.errors import NotFoundError

        raise NotFoundError("Produk tidak ditemukan.")
    return product


def apply_movement(
    db: Session,
    *,
    product: Product,
    movement_type: MovementType,
    delta: int,
    qty_recorded: int,
    reason: str | None,
    user_id: int | None,
    ref_sale_id: int | None = None,
) -> StockMovement:
    """Change a product stock level and record why.

    delta is the signed change applied to Product.stock. qty_recorded is what
    the movement row stores, which for a sale is the quantity sold rather than
    the negative delta.
    """
    new_stock = product.stock + delta
    if new_stock < 0:
        raise ValidationError(
            f"Perubahan stok membuat stok {product.name} menjadi negatif. "
            f"Stok saat ini {product.stock}, perubahan {delta}."
        )

    product.stock = new_stock
    movement = StockMovement(
        product_id=product.id,
        type=movement_type,
        qty=qty_recorded,
        reason=reason,
        user_id=user_id,
        ref_sale_id=ref_sale_id,
    )
    db.add(movement)
    db.flush()
    return movement


def record_stock_in(db: Session, payload: StockInIn, user_id: int) -> StockMovement:
    """Record incoming stock (FR-07)."""
    product = lock_product(db, payload.product_id)
    return apply_movement(
        db,
        product=product,
        movement_type=MovementType.IN,
        delta=payload.qty,
        qty_recorded=payload.qty,
        reason=payload.reason,
        user_id=user_id,
    )


def record_adjustment(db: Session, payload: StockAdjustIn, user_id: int) -> StockMovement:
    """Record a stock opname adjustment (FR-08).

    The reason is mandatory at the schema level. The stored qty is the signed
    difference, so the history shows whether the count found more or less than
    the system expected.
    """
    product = lock_product(db, payload.product_id)
    delta = payload.counted_qty - product.stock
    if delta == 0:
        raise ValidationError(
            f"Hasil hitung sama dengan stok tercatat ({product.stock}). "
            "Tidak ada penyesuaian yang perlu disimpan."
        )
    return apply_movement(
        db,
        product=product,
        movement_type=MovementType.ADJUST,
        delta=delta,
        qty_recorded=delta,
        reason=payload.reason,
        user_id=user_id,
    )


def list_movements(
    db: Session,
    *,
    product_id: int | None = None,
    limit: int = 200,
) -> list[StockMovement]:
    """Return the stock movement history, newest first (FR-10)."""
    # Eager load both relations. Without this, rendering N rows issues 2N extra
    # queries for the product and user names, which took 2.2 seconds for 200 rows.
    query = select(StockMovement).options(
        selectinload(StockMovement.product), selectinload(StockMovement.user)
    )
    if product_id is not None:
        get_product(db, product_id)
        query = query.where(StockMovement.product_id == product_id)
    query = query.order_by(StockMovement.created_at.desc(), StockMovement.id.desc()).limit(limit)
    return list(db.scalars(query))

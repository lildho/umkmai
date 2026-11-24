"""Stock rule tests (FR-07, FR-08, FR-10, FR-11, NFR-06)."""

import pytest
from sqlalchemy import select, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import MovementType, Product, StockMovement
from app.schemas.stock import StockAdjustIn, StockInIn
from app.services import stock as stock_service
from app.services.errors import ValidationError
from tests.conftest import make_product


def test_stock_in_increases_stock_and_logs_movement(db: Session, owner) -> None:
    """Recording incoming stock raises the level and leaves an IN row (FR-07, FR-10)."""
    product = make_product(db, stock=10)

    movement = stock_service.record_stock_in(
        db, StockInIn(product_id=product.id, qty=15, reason="Kirim dari supplier"), owner.id
    )
    db.commit()

    db.refresh(product)
    assert product.stock == 25
    assert movement.type == MovementType.IN
    assert movement.qty == 15
    assert movement.reason == "Kirim dari supplier"
    assert movement.user_id == owner.id


def test_adjustment_records_the_signed_difference(db: Session, owner) -> None:
    """A stock opname stores the difference, not the counted figure (FR-08)."""
    product = make_product(db, stock=20)

    movement = stock_service.record_adjustment(
        db,
        StockAdjustIn(product_id=product.id, counted_qty=17, reason="Hasil opname gudang"),
        owner.id,
    )
    db.commit()

    db.refresh(product)
    assert product.stock == 17
    assert movement.type == MovementType.ADJUST
    assert movement.qty == -3, "a shortfall of three must be stored as -3"


def test_adjustment_upwards_is_positive(db: Session, owner) -> None:
    """Finding more than recorded stores a positive difference."""
    product = make_product(db, stock=5)
    movement = stock_service.record_adjustment(
        db, StockAdjustIn(product_id=product.id, counted_qty=8, reason="Temuan opname"), owner.id
    )
    db.commit()
    assert movement.qty == 3
    db.refresh(product)
    assert product.stock == 8


def test_adjustment_without_change_is_rejected(db: Session, owner) -> None:
    """A no-op adjustment is refused rather than written as a zero movement."""
    product = make_product(db, stock=12)
    with pytest.raises(ValidationError):
        stock_service.record_adjustment(
            db,
            StockAdjustIn(product_id=product.id, counted_qty=12, reason="Tidak ada perubahan"),
            owner.id,
        )


def test_adjustment_requires_a_reason() -> None:
    """The mandatory reason is enforced by the schema (FR-08)."""
    import pydantic

    with pytest.raises(pydantic.ValidationError):
        StockAdjustIn(product_id=1, counted_qty=5, reason="")


def test_service_refuses_to_drive_stock_negative(db: Session, owner) -> None:
    """apply_movement rejects a change that would go below zero (NFR-06)."""
    product = make_product(db, stock=3)
    with pytest.raises(ValidationError):
        stock_service.apply_movement(
            db,
            product=product,
            movement_type=MovementType.OUT,
            delta=-5,
            qty_recorded=5,
            reason="percobaan",
            user_id=owner.id,
        )


def test_database_itself_refuses_negative_stock(db: Session) -> None:
    """The check constraint blocks negative stock even on a raw UPDATE (NFR-06).

    This is the second layer: if application code ever forgets to check, the
    database still refuses.
    """
    product = make_product(db, stock=2)
    db.commit()

    with pytest.raises(IntegrityError):
        db.execute(
            text("UPDATE products SET stock = -1 WHERE id = :pid"), {"pid": product.id}
        )
        db.commit()
    db.rollback()


def test_movement_history_is_newest_first(db: Session, owner) -> None:
    """The history lists the most recent movement first (FR-10)."""
    product = make_product(db, stock=0)
    for qty in (5, 7, 9):
        stock_service.record_stock_in(db, StockInIn(product_id=product.id, qty=qty), owner.id)
    db.commit()

    movements = stock_service.list_movements(db, product_id=product.id)
    assert [row.qty for row in movements] == [9, 7, 5]


def test_movement_history_can_be_filtered_by_product(db: Session, owner) -> None:
    """Filtering returns only the requested product movements (FR-10)."""
    first = make_product(db, sku="A-1", name="Produk A")
    second = make_product(db, sku="B-1", name="Produk B")
    stock_service.record_stock_in(db, StockInIn(product_id=first.id, qty=3), owner.id)
    stock_service.record_stock_in(db, StockInIn(product_id=second.id, qty=4), owner.id)
    db.commit()

    rows = stock_service.list_movements(db, product_id=second.id)
    assert len(rows) == 1
    assert rows[0].product_id == second.id


def test_low_stock_uses_at_or_below_minimum(db: Session) -> None:
    """FR-11 marks products at or equal to the minimum, not only below it."""
    from app.services.catalog import low_stock_products

    make_product(db, sku="EQ-1", name="Sama dengan minimum", stock=5, min_stock=5)
    make_product(db, sku="LT-1", name="Di bawah minimum", stock=2, min_stock=5)
    make_product(db, sku="GT-1", name="Di atas minimum", stock=9, min_stock=5)
    make_product(db, sku="OFF-1", name="Nonaktif", stock=0, min_stock=5, is_active=False)
    db.commit()

    names = {product.name for product in low_stock_products(db)}
    assert names == {"Sama dengan minimum", "Di bawah minimum"}, (
        "equal-to-minimum must count as low, above-minimum must not, "
        "and inactive products are excluded"
    )


def test_product_creation_starts_at_zero_stock(db: Session) -> None:
    """A new product has no stock until a movement gives it some (FR-04, FR-10)."""
    from app.schemas.catalog import ProductCreate
    from app.services.catalog import create_product

    product = create_product(
        db,
        ProductCreate(sku="NEW-1", name="Produk Baru", price=10000, cost=4000, min_stock=3),
    )
    db.commit()
    assert product.stock == 0
    assert db.scalar(
        select(StockMovement).where(StockMovement.product_id == product.id)
    ) is None


def test_every_stock_change_leaves_a_movement(db: Session, owner) -> None:
    """Stock in plus an adjustment produce exactly two movement rows (FR-10)."""
    product = make_product(db, stock=0)
    stock_service.record_stock_in(db, StockInIn(product_id=product.id, qty=10), owner.id)
    stock_service.record_adjustment(
        db, StockAdjustIn(product_id=product.id, counted_qty=8, reason="opname"), owner.id
    )
    db.commit()

    rows = db.scalars(
        select(StockMovement).where(StockMovement.product_id == product.id)
    ).all()
    assert len(rows) == 2
    assert {row.type for row in rows} == {MovementType.IN, MovementType.ADJUST}
    db.refresh(product)
    assert product.stock == 8
    assert product.stock == sum(row.qty for row in rows), (
        "the movement history must add up to the recorded stock level"
    )


def test_stock_in_rejects_non_positive_quantity() -> None:
    """Incoming stock must be a positive quantity (FR-07)."""
    import pydantic

    with pytest.raises(pydantic.ValidationError):
        StockInIn(product_id=1, qty=0)
    with pytest.raises(pydantic.ValidationError):
        StockInIn(product_id=1, qty=-5)


def test_stock_endpoints_persist_through_the_api(owner_client, db: Session) -> None:
    """The HTTP route commits the change, not just the service call (FR-07)."""
    product = make_product(db, sku="API-1", stock=4)

    response = owner_client.post(
        "/api/stock/in", json={"product_id": product.id, "qty": 6, "reason": "restock"}
    )
    assert response.status_code == 201, response.text

    fresh = db.scalar(select(Product).where(Product.id == product.id))
    db.refresh(fresh)
    assert fresh.stock == 10

"""Sale tests: validation, atomicity and access (FR-09, FR-12 to FR-16, NFR-06)."""

import pytest
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import MovementType, Sale, SaleItem, SaleStatus, StockMovement
from app.schemas.sales import SaleCreate, SaleItemIn
from app.services import sales as sales_service
from app.services.errors import InsufficientStockError, NotFoundError, ValidationError
from tests.conftest import make_product


def _cart(product_id: int, qty: int = 1, method: str = "cash") -> SaleCreate:
    """Build a one-line cart payload."""
    return SaleCreate(items=[SaleItemIn(product_id=product_id, qty=qty)], payment_method=method)


def test_sale_decrements_stock_and_logs_an_out_movement(db: Session, cashier) -> None:
    """Saving a sale reduces stock and records why (FR-09, FR-10)."""
    product = make_product(db, stock=10, price=18000, cost=7500)

    sale = sales_service.create_sale(db, _cart(product.id, 3), cashier)
    db.commit()

    db.refresh(product)
    assert product.stock == 7
    assert sale.total == 54000

    movement = db.scalar(
        select(StockMovement).where(StockMovement.ref_sale_id == sale.id)
    )
    assert movement.type == MovementType.OUT
    assert movement.qty == 3
    assert sale.invoice_no in movement.reason


def test_sale_is_rejected_when_stock_is_insufficient(db: Session, cashier) -> None:
    """FR-14: a sale beyond available stock is refused."""
    product = make_product(db, stock=2)

    with pytest.raises(InsufficientStockError) as excinfo:
        sales_service.create_sale(db, _cart(product.id, 5), cashier)

    assert excinfo.value.requested == 5
    assert excinfo.value.available == 2


def test_rejected_sale_writes_nothing_at_all(db: Session, cashier) -> None:
    """NFR-06: a failed sale leaves no sale, no line and no movement.

    This is the atomicity requirement in the definition of done. The cart holds
    one line that is fine and one that is not, so a non-atomic implementation
    would leave the first line committed.
    """
    ok_product = make_product(db, sku="OK-1", name="Cukup", stock=10)
    short_product = make_product(db, sku="NO-1", name="Kurang", stock=1)
    db.commit()

    payload = SaleCreate(
        items=[
            SaleItemIn(product_id=ok_product.id, qty=2),
            SaleItemIn(product_id=short_product.id, qty=9),
        ],
        payment_method="cash",
    )

    with pytest.raises(InsufficientStockError):
        sales_service.create_sale(db, payload, cashier)
    db.rollback()

    assert db.scalar(select(func.count(Sale.id))) == 0
    assert db.scalar(select(func.count(SaleItem.id))) == 0
    assert db.scalar(select(func.count(StockMovement.id))) == 0

    db.refresh(ok_product)
    db.refresh(short_product)
    assert ok_product.stock == 10, "the good line must not have been deducted"
    assert short_product.stock == 1


def test_atomicity_through_the_api(owner_client, db: Session) -> None:
    """The same guarantee holds through the HTTP endpoint, not only the service."""
    ok_product = make_product(db, sku="API-OK", name="Cukup", stock=10)
    short_product = make_product(db, sku="API-NO", name="Kurang", stock=1)

    response = owner_client.post(
        "/api/sales",
        json={
            "items": [
                {"product_id": ok_product.id, "qty": 2},
                {"product_id": short_product.id, "qty": 9},
            ],
            "payment_method": "cash",
        },
    )
    assert response.status_code == 422, response.text
    assert "tidak mencukupi" in response.json()["detail"]

    assert db.scalar(select(func.count(Sale.id))) == 0
    db.refresh(ok_product)
    assert ok_product.stock == 10


def test_sale_down_to_exactly_zero_is_allowed(db: Session, cashier) -> None:
    """Selling the last unit is fine. Only going below zero is refused."""
    product = make_product(db, stock=4)
    sales_service.create_sale(db, _cart(product.id, 4), cashier)
    db.commit()
    db.refresh(product)
    assert product.stock == 0


def test_repeated_lines_are_combined_before_the_stock_check(db: Session, cashier) -> None:
    """Two lines for one product are checked as a combined quantity.

    Checking each line separately would let a cart of 3 + 3 pass against a stock
    of 4 and drive the level negative.
    """
    product = make_product(db, stock=4)

    payload = SaleCreate(
        items=[
            SaleItemIn(product_id=product.id, qty=3),
            SaleItemIn(product_id=product.id, qty=3),
        ],
        payment_method="cash",
    )
    with pytest.raises(InsufficientStockError) as excinfo:
        sales_service.create_sale(db, payload, cashier)
    assert excinfo.value.requested == 6


def test_repeated_lines_become_one_sale_line(db: Session, cashier) -> None:
    """When stock allows it, duplicate lines merge into a single line."""
    product = make_product(db, stock=10, price=5000)
    sale = sales_service.create_sale(
        db,
        SaleCreate(
            items=[
                SaleItemIn(product_id=product.id, qty=2),
                SaleItemIn(product_id=product.id, qty=3),
            ],
            payment_method="cash",
        ),
        cashier,
    )
    db.commit()

    lines = db.scalars(select(SaleItem).where(SaleItem.sale_id == sale.id)).all()
    assert len(lines) == 1
    assert lines[0].qty == 5
    assert sale.total == 25000


def test_price_comes_from_the_product_not_the_request(owner_client, db: Session) -> None:
    """A client cannot set its own price. The total is computed server-side."""
    product = make_product(db, stock=5, price=18000, cost=7500)

    response = owner_client.post(
        "/api/sales",
        json={
            "items": [{"product_id": product.id, "qty": 2, "unit_price": 1}],
            "payment_method": "cash",
        },
    )
    assert response.status_code == 201, response.text
    body = response.json()
    assert body["total"] == 36000
    assert body["items"][0]["unit_price"] == 18000
    assert body["items"][0]["unit_cost"] == 7500


def test_inactive_product_cannot_be_sold(db: Session, cashier) -> None:
    """A deactivated product is refused at the till (FR-04)."""
    product = make_product(db, stock=10, is_active=False)
    with pytest.raises(ValidationError):
        sales_service.create_sale(db, _cart(product.id, 1), cashier)


def test_unknown_product_is_refused(db: Session, cashier) -> None:
    """A cart naming a product that does not exist is refused."""
    with pytest.raises(NotFoundError):
        sales_service.create_sale(db, _cart(999_999, 1), cashier)


def test_invoice_numbers_are_sequential_per_day(db: Session, cashier) -> None:
    """FR-13: invoice numbers run INV-YYYYMMDD-0001, 0002, and so on.

    The date in the number is the shop calendar day in the business timezone.
    The containers run in UTC, so numbering by the UTC day would stamp an
    evening sale with yesterday date while every screen showed today.
    """
    from app.core.timezones import today_local

    product = make_product(db, stock=50)
    numbers = []
    for _ in range(3):
        sale = sales_service.create_sale(db, _cart(product.id, 1), cashier)
        db.commit()
        numbers.append(sale.invoice_no)

    prefix = f"INV-{today_local():%Y%m%d}-"
    assert numbers == [f"{prefix}0001", f"{prefix}0002", f"{prefix}0003"]


def test_invoice_date_matches_the_business_day_not_utc(db: Session, cashier) -> None:
    """The invoice date follows Asia/Jakarta, which can differ from the UTC date."""
    from datetime import UTC, datetime

    from app.core.timezones import today_local

    product = make_product(db, stock=10)
    sale = sales_service.create_sale(db, _cart(product.id, 1), cashier)
    db.commit()

    assert sale.invoice_no.startswith(f"INV-{today_local():%Y%m%d}-")
    utc_today = datetime.now(UTC).date()
    if utc_today != today_local():
        assert not sale.invoice_no.startswith(f"INV-{utc_today:%Y%m%d}-"), (
            "the invoice must be numbered by the Jakarta day, not the UTC day"
        )


def test_empty_cart_is_refused() -> None:
    """A sale needs at least one line (FR-12)."""
    import pydantic

    with pytest.raises(pydantic.ValidationError):
        SaleCreate(items=[], payment_method="cash")


def test_non_positive_quantity_is_refused() -> None:
    """A cart line must be a positive quantity (FR-12)."""
    import pydantic

    with pytest.raises(pydantic.ValidationError):
        SaleItemIn(product_id=1, qty=0)


def test_payment_method_must_be_a_known_label() -> None:
    """Payment is a label from a fixed list. There is no gateway (PRD section 2)."""
    import pydantic

    with pytest.raises(pydantic.ValidationError):
        SaleCreate(items=[SaleItemIn(product_id=1, qty=1)], payment_method="credit_card")


def test_void_returns_stock_and_keeps_the_sale(db: Session, owner, cashier) -> None:
    """FR-16: voiding returns stock and records the reason, without deleting."""
    product = make_product(db, stock=10)
    sale = sales_service.create_sale(db, _cart(product.id, 4), cashier)
    db.commit()
    db.refresh(product)
    assert product.stock == 6

    voided = sales_service.void_sale(db, sale.id, "Pesanan salah", owner)
    db.commit()

    db.refresh(product)
    assert product.stock == 10
    assert voided.status == SaleStatus.VOIDED
    assert voided.void_reason == "Pesanan salah"
    assert db.scalar(select(func.count(Sale.id))) == 1, "void must not delete the sale"

    returned = db.scalar(
        select(StockMovement).where(StockMovement.type == MovementType.VOID_RETURN)
    )
    assert returned.qty == 4


def test_a_sale_cannot_be_voided_twice(db: Session, owner, cashier) -> None:
    """Voiding an already voided sale is refused, so stock is not returned twice."""
    product = make_product(db, stock=10)
    sale = sales_service.create_sale(db, _cart(product.id, 2), cashier)
    sales_service.void_sale(db, sale.id, "Pertama", owner)
    db.commit()

    with pytest.raises(ValidationError):
        sales_service.void_sale(db, sale.id, "Kedua", owner)
    db.rollback()

    db.refresh(product)
    assert product.stock == 10


def test_voided_sales_are_excluded_from_reports(db: Session, owner, cashier) -> None:
    """A voided sale is not revenue (FR-17)."""
    from app.core.timezones import today_local
    from app.services.reports import sales_report

    product = make_product(db, stock=20, price=10000)
    kept = sales_service.create_sale(db, _cart(product.id, 2), cashier)
    dropped = sales_service.create_sale(db, _cart(product.id, 3), cashier)
    sales_service.void_sale(db, dropped.id, "Dibatalkan", owner)
    db.commit()

    today = today_local()
    report = sales_report(db, today, today)
    assert report.total_revenue == kept.total == 20000
    assert report.total_transactions == 1


def test_cashier_sees_only_their_own_sales(db: Session, owner, cashier) -> None:
    """FR-15: a cashier list excludes other people sales."""
    product = make_product(db, stock=20)
    own = sales_service.create_sale(db, _cart(product.id, 1), cashier)
    other = sales_service.create_sale(db, _cart(product.id, 1), owner)
    db.commit()

    cashier_view = sales_service.list_sales(db, viewer=cashier)
    assert [row.id for row in cashier_view] == [own.id]

    owner_view = sales_service.list_sales(db, viewer=owner)
    assert {row.id for row in owner_view} == {own.id, other.id}


def test_cashier_cannot_open_another_sale_detail(db: Session, owner, cashier) -> None:
    """Asking for someone else sale answers not-found, not forbidden (FR-15).

    A 403 would confirm the invoice exists and belongs to another cashier.
    """
    product = make_product(db, stock=20)
    other = sales_service.create_sale(db, _cart(product.id, 1), owner)
    db.commit()

    with pytest.raises(NotFoundError):
        sales_service.get_sale_for_viewer(db, other.id, cashier)


def test_sale_detail_includes_its_lines(owner_client, db: Session) -> None:
    """The detail endpoint returns the lines with product names (FR-15)."""
    product = make_product(db, sku="DET-1", name="Kopi Detail", stock=5, price=12000)
    created = owner_client.post(
        "/api/sales",
        json={"items": [{"product_id": product.id, "qty": 2}], "payment_method": "qris_manual"},
    )
    assert created.status_code == 201, created.text

    detail = owner_client.get(f"/api/sales/{created.json()['id']}")
    assert detail.status_code == 200
    body = detail.json()
    assert body["payment_method"] == "qris_manual"
    assert body["total"] == 24000
    assert body["items"][0]["product_name"] == "Kopi Detail"

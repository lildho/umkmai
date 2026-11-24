"""Catalogue, filter and report tests (FR-04 to FR-06, FR-17, FR-19)."""

import pytest
from sqlalchemy.orm import Session

from app.schemas.catalog import ProductCreate, ProductUpdate
from app.services import catalog as catalog_service
from app.services.errors import ConflictError, ValidationError
from tests.conftest import make_product


def test_duplicate_sku_is_refused(db: Session) -> None:
    """SKUs are unique (FR-04)."""
    catalog_service.create_product(
        db, ProductCreate(sku="DUP-1", name="Pertama", price=1000, cost=500)
    )
    db.commit()

    with pytest.raises(ConflictError):
        catalog_service.create_product(
            db, ProductCreate(sku="DUP-1", name="Kedua", price=2000, cost=900)
        )


def test_product_update_cannot_steal_another_sku(db: Session) -> None:
    """Renaming a SKU onto an existing one is refused (FR-04)."""
    first = make_product(db, sku="KEEP-1")
    make_product(db, sku="TAKEN-1", name="Lain")
    db.commit()

    with pytest.raises(ConflictError):
        catalog_service.update_product(db, first.id, ProductUpdate(sku="TAKEN-1"))


def test_unknown_category_is_refused(db: Session) -> None:
    """A product cannot point at a category that does not exist."""
    with pytest.raises(ValidationError):
        catalog_service.create_product(
            db,
            ProductCreate(
                sku="CAT-1", name="Produk", price=1000, cost=500, category_id=999_999
            ),
        )


def test_category_in_use_cannot_be_deleted(db: Session, category) -> None:
    """Deleting a category that products use is refused (FR-05)."""
    make_product(db, sku="INUSE-1", category_id=category.id)
    db.commit()

    with pytest.raises(ConflictError):
        catalog_service.delete_category(db, category.id)


def test_duplicate_category_name_is_refused(db: Session, category) -> None:
    """Category names are unique (FR-05)."""
    with pytest.raises(ConflictError):
        catalog_service.create_category(db, category.name)


def test_search_matches_name_or_sku(db: Session) -> None:
    """FR-06: search covers both the name and the SKU."""
    make_product(db, sku="KOPI-01", name="Es Kopi Susu")
    make_product(db, sku="TEH-01", name="Es Teh Manis")
    db.commit()

    assert len(catalog_service.list_products(db, search="kopi")) == 1
    assert len(catalog_service.list_products(db, search="TEH-01")) == 1
    assert len(catalog_service.list_products(db, search="Es")) == 2


def test_stock_status_filter_separates_low_from_empty(db: Session) -> None:
    """FR-06: the low filter excludes products that are completely out."""
    make_product(db, sku="S-OK", name="Aman", stock=20, min_stock=5)
    make_product(db, sku="S-LOW", name="Menipis", stock=3, min_stock=5)
    make_product(db, sku="S-EMPTY", name="Habis", stock=0, min_stock=5)
    db.commit()

    names = lambda status: {  # noqa: E731
        p.name for p in catalog_service.list_products(db, stock_status=status)
    }
    assert names("safe") == {"Aman"}
    assert names("low") == {"Menipis"}
    assert names("empty") == {"Habis"}
    assert names("all") == {"Aman", "Menipis", "Habis"}


def test_unknown_stock_status_is_refused(db: Session) -> None:
    """An unrecognised filter value is an error, not a silent all-results answer."""
    with pytest.raises(ValidationError):
        catalog_service.list_products(db, stock_status="whatever")


def test_category_filter(db: Session, category) -> None:
    """Products can be filtered by category (FR-06)."""
    make_product(db, sku="IN-CAT", name="Dalam kategori", category_id=category.id)
    make_product(db, sku="NO-CAT", name="Tanpa kategori")
    db.commit()

    rows = catalog_service.list_products(db, category_id=category.id)
    assert [row.name for row in rows] == ["Dalam kategori"]


def test_inactive_products_can_be_excluded(db: Session) -> None:
    """The cashier screen needs to hide deactivated products (FR-04, FR-06)."""
    make_product(db, sku="ON-1", name="Aktif")
    make_product(db, sku="OFF-1", name="Nonaktif", is_active=False)
    db.commit()

    assert len(catalog_service.list_products(db, include_inactive=True)) == 2
    assert len(catalog_service.list_products(db, include_inactive=False)) == 1


def test_update_can_deactivate_a_product(db: Session) -> None:
    """Deactivating is an update, not a delete (FR-04)."""
    product = make_product(db, sku="DEACT-1")
    db.commit()

    updated = catalog_service.update_product(db, product.id, ProductUpdate(is_active=False))
    db.commit()
    assert updated.is_active is False


def test_dashboard_reports_today_only(db: Session, cashier) -> None:
    """FR-19: the headline figures cover today, and the charts cover the ranges."""
    from datetime import UTC, datetime, timedelta

    from app.models import Sale, SaleItem, SaleStatus
    from app.services.reports import dashboard

    product = make_product(db, stock=100, price=10000, cost=4000, min_stock=200)

    # One sale today, one three days ago.
    for days_ago, qty in ((0, 2), (3, 5)):
        moment = datetime.now(UTC) - timedelta(days=days_ago)
        sale = Sale(
            invoice_no=f"INV-TEST-{days_ago}",
            cashier_id=cashier.id,
            total=product.price * qty,
            payment_method="cash",
            status=SaleStatus.COMPLETED,
            created_at=moment,
        )
        db.add(sale)
        db.flush()
        db.add(
            SaleItem(
                sale_id=sale.id,
                product_id=product.id,
                qty=qty,
                unit_price=product.price,
                unit_cost=product.cost,
                subtotal=product.price * qty,
            )
        )
    db.commit()

    result = dashboard(db)
    assert result.revenue_today == 20000
    assert result.transactions_today == 1
    assert result.top_products_today[0].qty_sold == 2
    # min_stock is above the stock level, so the product shows as low (FR-11).
    assert [item.product_id for item in result.low_stock] == [product.id]
    # Both sales fall inside the 7-day and 30-day windows.
    assert sum(row.revenue for row in result.sales_last_7_days) == 70000
    assert sum(row.revenue for row in result.sales_last_30_days) == 70000


def test_report_rejects_a_backwards_date_range(db: Session) -> None:
    """A start date after the end date is an error (FR-17)."""
    from datetime import date, timedelta

    from app.services.reports import sales_report

    today = date.today()
    with pytest.raises(ValidationError):
        sales_report(db, today, today - timedelta(days=1))


def test_report_breaks_down_by_product_and_category(db: Session, cashier, category) -> None:
    """FR-17: the report groups by product and by category, with gross profit."""
    from app.core.timezones import today_local
    from app.schemas.sales import SaleCreate, SaleItemIn
    from app.services.reports import sales_report
    from app.services.sales import create_sale

    first = make_product(
        db, sku="R-1", name="Kopi", price=20000, cost=8000, stock=50, category_id=category.id
    )
    second = make_product(
        db, sku="R-2", name="Teh", price=10000, cost=3000, stock=50, category_id=category.id
    )
    db.commit()

    create_sale(
        db,
        SaleCreate(
            items=[
                SaleItemIn(product_id=first.id, qty=3),
                SaleItemIn(product_id=second.id, qty=2),
            ],
            payment_method="cash",
        ),
        cashier,
    )
    db.commit()

    today = today_local()
    report = sales_report(db, today, today)

    assert report.total_revenue == 80000
    assert report.total_gross_profit == (60000 - 24000) + (20000 - 6000)

    by_product = {row.product_name: row for row in report.by_product}
    assert by_product["Kopi"].qty_sold == 3
    assert by_product["Kopi"].revenue == 60000
    assert by_product["Kopi"].gross_profit == 36000

    assert len(report.by_category) == 1
    assert report.by_category[0].category_name == category.name
    assert report.by_category[0].qty_sold == 5


def test_product_response_flags_low_stock(owner_client, db: Session) -> None:
    """The API marks low-stock products so the frontend can badge them (FR-11)."""
    make_product(db, sku="FLAG-LOW", name="Menipis", stock=2, min_stock=5)
    make_product(db, sku="FLAG-OK", name="Aman", stock=20, min_stock=5)

    rows = {row["name"]: row for row in owner_client.get("/api/products").json()}
    assert rows["Menipis"]["is_low_stock"] is True
    assert rows["Aman"]["is_low_stock"] is False

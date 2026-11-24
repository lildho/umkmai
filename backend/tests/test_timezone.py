"""Daily figures must follow the shop calendar day, not the UTC day (FR-19, NFR-03).

The containers run in UTC and the shop runs in Asia/Jakarta, 7 hours ahead. A
sale rung up in the evening therefore falls on the next UTC day. If the reports
grouped by the UTC date, the owner evening revenue would silently move to
tomorrow, which is exactly the kind of wrong number the PRD forbids.
"""

from datetime import UTC, datetime, timedelta
from zoneinfo import ZoneInfo

from sqlalchemy.orm import Session

from app.core.timezones import today_local
from app.models import Sale, SaleItem, SaleStatus
from app.services.reports import dashboard, sales_report
from tests.conftest import make_product

JAKARTA = ZoneInfo("Asia/Jakarta")


def _add_sale(db: Session, product, cashier, when: datetime, qty: int, tag: str) -> Sale:
    """Insert a completed sale at an exact instant."""
    sale = Sale(
        invoice_no=f"INV-TZ-{tag}",
        cashier_id=cashier.id,
        total=product.price * qty,
        payment_method="cash",
        status=SaleStatus.COMPLETED,
        created_at=when,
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
    db.flush()
    return sale


def test_evening_jakarta_sale_counts_today_not_tomorrow(db: Session, cashier) -> None:
    """A sale at 21.00 Jakarta belongs to that Jakarta day.

    21.00 Jakarta is 14.00 UTC the same day, so this case alone would pass even
    with UTC grouping. It is here as the companion to the midnight case below.
    """
    product = make_product(db, stock=100, price=10000, cost=4000)
    today = today_local()
    evening = datetime.combine(today, datetime.min.time(), tzinfo=JAKARTA) + timedelta(hours=21)
    _add_sale(db, product, cashier, evening.astimezone(UTC), 2, "evening")
    db.commit()

    report = sales_report(db, today, today)
    assert report.total_revenue == 20000
    assert report.total_transactions == 1


def test_sale_just_after_jakarta_midnight_is_not_counted_yesterday(
    db: Session, cashier
) -> None:
    """A sale at 00.30 Jakarta belongs to the new Jakarta day.

    00.30 Jakarta is 17.30 UTC on the previous day. Grouping by the UTC date
    would file this sale under yesterday. This is the case that fails if the
    timezone handling is wrong.
    """
    product = make_product(db, stock=100, price=10000, cost=4000)
    today = today_local()
    just_after_midnight = datetime.combine(
        today, datetime.min.time(), tzinfo=JAKARTA
    ) + timedelta(minutes=30)
    assert just_after_midnight.astimezone(UTC).date() < today, (
        "this test only means something while 00.30 Jakarta is still yesterday in UTC"
    )

    _add_sale(db, product, cashier, just_after_midnight.astimezone(UTC), 3, "midnight")
    db.commit()

    today_report = sales_report(db, today, today)
    assert today_report.total_revenue == 30000, "the sale must count on the Jakarta day"

    yesterday = today - timedelta(days=1)
    yesterday_report = sales_report(db, yesterday, yesterday)
    assert yesterday_report.total_revenue == 0, "and must not also count on the UTC day"


def test_dashboard_today_uses_the_business_day(db: Session, cashier) -> None:
    """The dashboard headline figures follow the Jakarta day (FR-19)."""
    product = make_product(db, stock=100, price=10000, cost=4000)
    today = today_local()
    start_of_day = datetime.combine(today, datetime.min.time(), tzinfo=JAKARTA)

    _add_sale(db, product, cashier, (start_of_day + timedelta(minutes=15)).astimezone(UTC), 1, "a")
    _add_sale(db, product, cashier, (start_of_day + timedelta(hours=22)).astimezone(UTC), 4, "b")
    # Clearly on the previous Jakarta day, so it must be excluded.
    _add_sale(db, product, cashier, (start_of_day - timedelta(hours=3)).astimezone(UTC), 7, "c")
    db.commit()

    result = dashboard(db, today=today)
    assert result.transactions_today == 2
    assert result.revenue_today == 50000
    assert result.top_products_today[0].qty_sold == 5


def test_today_local_matches_the_configured_zone() -> None:
    """today_local follows the configured business timezone, not the host clock."""
    assert today_local() == datetime.now(JAKARTA).date()

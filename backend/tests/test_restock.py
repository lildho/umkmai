"""Restock arithmetic tests (FR-23, PRD section 7.2).

These pin the numbers, because CLAUDE.md requires the recommendation to be
computed by code and only explained by the model. If the arithmetic drifts, the
owner buys the wrong quantity, and no amount of fluent explanation fixes that.
"""

from datetime import timedelta

import pytest
from sqlalchemy.orm import Session

from app.ai.restock import (
    DEFAULT_TARGET_DAYS,
    LOOKBACK_DAYS,
    build_restock_report,
)
from app.core.timezones import today_local
from app.models import Sale, SaleItem, SaleStatus
from tests.conftest import make_product


def add_sale(db: Session, product, cashier, *, qty: int, days_ago: int, voided: bool = False):
    """Insert one sale of a product, dated a number of days back."""
    from datetime import datetime
    from zoneinfo import ZoneInfo

    jakarta = ZoneInfo("Asia/Jakarta")
    moment = datetime.now(jakarta) - timedelta(days=days_ago)
    sale = Sale(
        invoice_no=f"INV-RS-{product.id}-{days_ago}-{qty}-{int(voided)}",
        cashier_id=cashier.id,
        total=product.price * qty,
        payment_method="cash",
        status=SaleStatus.VOIDED if voided else SaleStatus.COMPLETED,
        void_reason="dibatalkan" if voided else None,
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
    db.flush()
    return sale


def only(report, product_id: int):
    """The single report row for a product, or None."""
    return next((item for item in report.items if item.product_id == product_id), None)


def test_average_is_total_sold_divided_by_the_window(db: Session, cashier) -> None:
    """28 units over the 14 day window is an average of 2.0 per day."""
    product = make_product(db, sku="RS-1", stock=100, min_stock=5)
    for day in range(14):
        add_sale(db, product, cashier, qty=2, days_ago=day)
    db.commit()

    report = build_restock_report(db, only_needing_attention=False)
    item = only(report, product.id)
    assert item.sold_last_period == 28
    assert item.avg_daily_sales == 2.0


def test_days_of_cover_is_stock_over_daily_rate(db: Session, cashier) -> None:
    """20 in stock at 2 per day is 10 days of cover."""
    product = make_product(db, sku="RS-2", stock=20, min_stock=5)
    for day in range(14):
        add_sale(db, product, cashier, qty=2, days_ago=day)
    db.commit()

    item = only(build_restock_report(db, only_needing_attention=False), product.id)
    assert item.avg_daily_sales == 2.0
    assert item.days_of_cover == 10.0


def test_suggested_purchase_covers_the_target_window(db: Session, cashier) -> None:
    """At 2 per day with 4 left, a 7 day target needs 14 - 4 = 10 more."""
    product = make_product(db, sku="RS-3", stock=4, min_stock=0)
    for day in range(14):
        add_sale(db, product, cashier, qty=2, days_ago=day)
    db.commit()

    item = only(build_restock_report(db, target_days=7), product.id)
    assert item.suggested_purchase == 10


def test_suggested_purchase_rounds_up(db: Session, cashier) -> None:
    """A fractional requirement rounds up, because half a portion is a portion.

    7 units over 14 days is 0.5 per day. Over a 7 day target that is 3.5, which
    must become 4, minus 1 already in stock, so 3.
    """
    product = make_product(db, sku="RS-4", stock=1, min_stock=0)
    for day in range(7):
        add_sale(db, product, cashier, qty=1, days_ago=day)
    db.commit()

    item = only(build_restock_report(db, target_days=7), product.id)
    assert item.avg_daily_sales == 0.5
    assert item.suggested_purchase == 3


def test_suggestion_never_leaves_stock_below_the_minimum(db: Session, cashier) -> None:
    """A slow seller still gets topped up to its minimum stock level.

    1 unit sold in 14 days is 0.07 per day, so the demand figure alone would
    suggest buying almost nothing. The minimum stock of 20 is the binding
    constraint, and the shortfall from 2 to 20 is 18.
    """
    product = make_product(db, sku="RS-5", stock=2, min_stock=20)
    add_sale(db, product, cashier, qty=1, days_ago=3)
    db.commit()

    item = only(build_restock_report(db, target_days=7), product.id)
    assert item.suggested_purchase == 18


def test_voided_sales_do_not_inflate_demand(db: Session, cashier) -> None:
    """A voided sale returned its stock, so it must not count as demand."""
    product = make_product(db, sku="RS-6", stock=50, min_stock=5)
    for day in range(14):
        add_sale(db, product, cashier, qty=1, days_ago=day)
    add_sale(db, product, cashier, qty=100, days_ago=1, voided=True)
    db.commit()

    item = only(build_restock_report(db, only_needing_attention=False), product.id)
    assert item.sold_last_period == 14, "the voided sale of 100 must be ignored"
    assert item.avg_daily_sales == 1.0


def test_sales_outside_the_window_are_ignored(db: Session, cashier) -> None:
    """Only the lookback window counts, so old spikes do not linger."""
    product = make_product(db, sku="RS-7", stock=50, min_stock=5)
    add_sale(db, product, cashier, qty=5, days_ago=2)
    add_sale(db, product, cashier, qty=500, days_ago=LOOKBACK_DAYS + 5)
    db.commit()

    item = only(build_restock_report(db, only_needing_attention=False), product.id)
    assert item.sold_last_period == 5


def test_no_sales_gives_no_cover_estimate_rather_than_a_guess(db: Session, cashier) -> None:
    """With no sales there is no rate, so days of cover is None, not zero.

    Reporting zero would read as "about to run out", which is the opposite of
    what no demand means.
    """
    product = make_product(db, sku="RS-8", stock=10, min_stock=20)
    db.commit()

    item = only(build_restock_report(db), product.id)
    assert item.avg_daily_sales == 0.0
    assert item.days_of_cover is None
    assert "belum dapat diperkirakan" in item.reason
    # It is still listed, because it sits below its minimum stock.
    assert item.suggested_purchase == 10


def test_empty_stock_is_urgent(db: Session, cashier) -> None:
    """A product with nothing left is always urgent."""
    product = make_product(db, sku="RS-9", stock=0, min_stock=5)
    db.commit()

    item = only(build_restock_report(db), product.id)
    assert item.urgency == "mendesak"
    assert item.reason == "Stok sudah habis."


def test_low_days_of_cover_is_urgent(db: Session, cashier) -> None:
    """Running out within three days counts as urgent even above minimum stock."""
    product = make_product(db, sku="RS-10", stock=4, min_stock=1)
    for day in range(14):
        add_sale(db, product, cashier, qty=2, days_ago=day)
    db.commit()

    item = only(build_restock_report(db), product.id)
    assert item.days_of_cover == 2.0
    assert item.urgency == "mendesak"


def test_healthy_product_is_left_out_by_default(db: Session, cashier) -> None:
    """A well-stocked, slow-moving product is not in the recommendation."""
    product = make_product(db, sku="RS-11", stock=1000, min_stock=5)
    add_sale(db, product, cashier, qty=1, days_ago=1)
    db.commit()

    assert only(build_restock_report(db), product.id) is None
    # It is still visible when the caller asks for everything.
    assert only(build_restock_report(db, only_needing_attention=False), product.id) is not None


def test_inactive_products_are_excluded(db: Session, cashier) -> None:
    """A deactivated product cannot be sold, so it is not restocked."""
    product = make_product(db, sku="RS-12", stock=0, min_stock=10, is_active=False)
    db.commit()

    assert only(build_restock_report(db, only_needing_attention=False), product.id) is None


def test_urgent_items_sort_first(db: Session, cashier) -> None:
    """The owner reads top down, so the most urgent row has to be first."""
    calm = make_product(db, sku="RS-13", stock=9, min_stock=10)
    empty = make_product(db, sku="RS-14", stock=0, min_stock=5)
    db.commit()

    report = build_restock_report(db)
    assert report.items[0].product_id == empty.id
    assert {item.product_id for item in report.items} == {calm.id, empty.id}
    assert report.urgent_items == 1
    assert report.total_items == 2


def test_report_records_the_inputs_it_used(db: Session) -> None:
    """The report carries its own parameters, so a figure can be re-derived."""
    db.commit()
    report = build_restock_report(db, target_days=10, lookback_days=21)
    assert report.lookback_days == 21
    assert report.target_days == 10
    assert report.generated_for == today_local()


def test_default_target_is_a_week(db: Session) -> None:
    """The documented default is seven days of cover."""
    db.commit()
    assert build_restock_report(db).target_days == DEFAULT_TARGET_DAYS


@pytest.mark.parametrize(("target", "lookback"), [(0, 14), (-1, 14), (7, 0), (7, -3)])
def test_nonsense_parameters_are_refused(db: Session, target: int, lookback: int) -> None:
    """A zero or negative window would divide by zero or mean nothing."""
    with pytest.raises(ValueError):
        build_restock_report(db, target_days=target, lookback_days=lookback)

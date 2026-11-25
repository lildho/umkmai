"""Restock recommendations (FR-23, PRD section 7.2).

Computed by ordinary code, never by the model. CLAUDE.md is explicit: the
numbers come from here and the LLM only explains them in words. That keeps the
recommendation reproducible and auditable, and means a hallucinated figure
cannot reach the owner as a purchase quantity.

The method, from PRD section 7.2:
  - average daily sales over the last 14 days
  - remaining stock
  - estimated days of cover left
  - suggested purchase quantity for a target number of days of cover

Only completed sales count. A voided sale returned its stock, so counting it
would inflate demand and over-order.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from datetime import date, timedelta

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.timezones import local_date, today_local
from app.models import Product, Sale, SaleItem, SaleStatus

# Window used to estimate demand. Short enough to follow a trend, long enough
# to cover both weekends, which PRD section 8 says are busier.
LOOKBACK_DAYS = 14

# How many days of cover a suggested purchase should buy.
DEFAULT_TARGET_DAYS = 7

# Days of cover at or below this are treated as urgent.
URGENT_DAYS = 3.0


@dataclass(frozen=True)
class RestockItem:
    """One product and what the arithmetic says about it."""

    product_id: int
    sku: str
    product_name: str
    unit: str
    stock: int
    min_stock: int
    sold_last_period: int
    avg_daily_sales: float
    days_of_cover: float | None
    suggested_purchase: int
    urgency: str
    reason: str


@dataclass(frozen=True)
class RestockReport:
    """The full recommendation, with the inputs that produced it."""

    generated_for: date
    lookback_days: int
    target_days: int
    items: tuple[RestockItem, ...]

    @property
    def total_items(self) -> int:
        return len(self.items)

    @property
    def urgent_items(self) -> int:
        return sum(1 for item in self.items if item.urgency == "mendesak")


def _sold_per_product(db: Session, date_from: date, date_to: date) -> dict[int, int]:
    """Units sold per product in the window, completed sales only."""
    query = (
        select(SaleItem.product_id, func.coalesce(func.sum(SaleItem.qty), 0))
        .select_from(Sale)
        .join(SaleItem, SaleItem.sale_id == Sale.id)
        .where(
            Sale.status == SaleStatus.COMPLETED,
            local_date(Sale.created_at) >= date_from,
            local_date(Sale.created_at) <= date_to,
        )
        .group_by(SaleItem.product_id)
    )
    return {row[0]: int(row[1]) for row in db.execute(query).all()}


def _classify(days_of_cover: float | None, stock: int, min_stock: int) -> str:
    """Turn the numbers into one of three urgency labels."""
    if stock <= 0:
        return "mendesak"
    if days_of_cover is not None and days_of_cover <= URGENT_DAYS:
        return "mendesak"
    if stock <= min_stock:
        return "perhatian"
    return "aman"


def _reason(item_stock: int, avg_daily: float, days_of_cover: float | None, unit: str) -> str:
    """A plain sentence explaining the figure, written by code not the model."""
    if item_stock <= 0:
        return "Stok sudah habis."
    if avg_daily <= 0:
        return (
            f"Tidak ada penjualan tercatat dalam {LOOKBACK_DAYS} hari terakhir, "
            "sehingga kebutuhan belum dapat diperkirakan dari penjualan."
        )
    if days_of_cover is not None:
        return (
            f"Rata-rata terjual {avg_daily:.1f} {unit} per hari, "
            f"sisa stok cukup untuk sekitar {days_of_cover:.1f} hari."
        )
    return "Perkiraan tidak tersedia."


def build_restock_report(
    db: Session,
    *,
    target_days: int = DEFAULT_TARGET_DAYS,
    lookback_days: int = LOOKBACK_DAYS,
    today: date | None = None,
    only_needing_attention: bool = True,
) -> RestockReport:
    """Compute the restock recommendation.

    A product is included when it is already at or below its minimum stock, or
    when the sales rate says it will run out within the target window. Setting
    only_needing_attention to False returns every active product instead, which
    is what the evaluation uses to check the arithmetic.
    """
    if target_days < 1:
        raise ValueError("target_days harus minimal 1.")
    if lookback_days < 1:
        raise ValueError("lookback_days harus minimal 1.")

    today = today or today_local()
    date_from = today - timedelta(days=lookback_days - 1)

    sold = _sold_per_product(db, date_from, today)
    products = list(db.scalars(select(Product).where(Product.is_active.is_(True))))

    items: list[RestockItem] = []
    for product in products:
        sold_qty = sold.get(product.id, 0)
        avg_daily = sold_qty / lookback_days

        # With no sales in the window there is no rate, so there is no honest
        # estimate of how long the stock lasts. Say so rather than invent one.
        days_of_cover = (product.stock / avg_daily) if avg_daily > 0 else None

        needs_attention = (
            product.stock <= product.min_stock
            or (days_of_cover is not None and days_of_cover < target_days)
        )
        if only_needing_attention and not needs_attention:
            continue

        # Buy enough to cover the target window, and at least enough to climb
        # back to the minimum stock level. Rounded up: a partial unit is a unit.
        needed_for_target = math.ceil(avg_daily * target_days)
        shortfall_to_minimum = max(0, product.min_stock - product.stock)
        suggested = max(0, needed_for_target - product.stock, shortfall_to_minimum)

        items.append(
            RestockItem(
                product_id=product.id,
                sku=product.sku,
                product_name=product.name,
                unit=product.unit,
                stock=product.stock,
                min_stock=product.min_stock,
                sold_last_period=sold_qty,
                avg_daily_sales=round(avg_daily, 2),
                days_of_cover=round(days_of_cover, 1) if days_of_cover is not None else None,
                suggested_purchase=suggested,
                urgency=_classify(days_of_cover, product.stock, product.min_stock),
                reason=_reason(product.stock, avg_daily, days_of_cover, product.unit),
            )
        )

    # Most urgent first: empty and fastest-emptying at the top.
    order = {"mendesak": 0, "perhatian": 1, "aman": 2}
    items.sort(
        key=lambda item: (
            order[item.urgency],
            item.days_of_cover if item.days_of_cover is not None else float("inf"),
            -item.suggested_purchase,
        )
    )

    return RestockReport(
        generated_for=today,
        lookback_days=lookback_days,
        target_days=target_days,
        items=tuple(items),
    )

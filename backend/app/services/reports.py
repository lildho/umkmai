"""Report and dashboard queries (FR-17, FR-19).

Voided sales are excluded from every figure. A voided sale is not revenue, and
its stock has already been returned.
"""

from datetime import date, timedelta

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.timezones import local_date, today_local
from app.models import Category, Product, Sale, SaleItem, SaleStatus
from app.schemas.reports import (
    DashboardOut,
    LowStockItem,
    SalesByCategoryRow,
    SalesByPeriodRow,
    SalesByProductRow,
    SalesReportOut,
    TopProduct,
)
from app.services.catalog import low_stock_products
from app.services.errors import ValidationError

DASHBOARD_TOP_PRODUCTS = 5


def _completed(query):
    """Restrict a query to completed sales."""
    return query.where(Sale.status == SaleStatus.COMPLETED)


def revenue_by_day(db: Session, date_from: date, date_to: date) -> list[SalesByPeriodRow]:
    """Revenue and transaction count per day, for days that had sales."""
    day = local_date(Sale.created_at).label("day")
    query = _completed(
        select(day, func.coalesce(func.sum(Sale.total), 0), func.count(Sale.id)).where(
            local_date(Sale.created_at) >= date_from,
            local_date(Sale.created_at) <= date_to,
        )
    ).group_by(day).order_by(day)

    return [
        SalesByPeriodRow(day=row[0], revenue=int(row[1]), transactions=int(row[2]))
        for row in db.execute(query).all()
    ]


def sales_report(db: Session, date_from: date, date_to: date) -> SalesReportOut:
    """Build the sales report per period, per product and per category (FR-17)."""
    if date_from > date_to:
        raise ValidationError("Tanggal awal tidak boleh melebihi tanggal akhir.")

    in_range = (
        local_date(Sale.created_at) >= date_from,
        local_date(Sale.created_at) <= date_to,
    )

    by_period = revenue_by_day(db, date_from, date_to)

    totals_query = _completed(
        select(
            func.coalesce(func.sum(Sale.total), 0),
            func.count(Sale.id),
        ).where(*in_range)
    )
    total_revenue, total_transactions = db.execute(totals_query).one()

    product_query = (
        _completed(
            select(
                Product.id,
                Product.name,
                func.coalesce(func.sum(SaleItem.qty), 0),
                func.coalesce(func.sum(SaleItem.subtotal), 0),
                func.coalesce(func.sum(SaleItem.unit_cost * SaleItem.qty), 0),
            )
            .select_from(Sale)
            .join(SaleItem, SaleItem.sale_id == Sale.id)
            .join(Product, Product.id == SaleItem.product_id)
            .where(*in_range)
        )
        .group_by(Product.id, Product.name)
        .order_by(func.coalesce(func.sum(SaleItem.subtotal), 0).desc(), Product.name)
    )
    by_product = [
        SalesByProductRow(
            product_id=row[0],
            product_name=row[1],
            qty_sold=int(row[2]),
            revenue=int(row[3]),
            cost=int(row[4]),
            gross_profit=int(row[3]) - int(row[4]),
        )
        for row in db.execute(product_query).all()
    ]

    category_query = (
        _completed(
            select(
                Category.id,
                func.coalesce(Category.name, "Tanpa kategori"),
                func.coalesce(func.sum(SaleItem.qty), 0),
                func.coalesce(func.sum(SaleItem.subtotal), 0),
            )
            .select_from(Sale)
            .join(SaleItem, SaleItem.sale_id == Sale.id)
            .join(Product, Product.id == SaleItem.product_id)
            .outerjoin(Category, Category.id == Product.category_id)
            .where(*in_range)
        )
        .group_by(Category.id, Category.name)
        .order_by(func.coalesce(func.sum(SaleItem.subtotal), 0).desc())
    )
    by_category = [
        SalesByCategoryRow(
            category_id=row[0],
            category_name=row[1] or "Tanpa kategori",
            qty_sold=int(row[2]),
            revenue=int(row[3]),
        )
        for row in db.execute(category_query).all()
    ]

    return SalesReportOut(
        date_from=date_from,
        date_to=date_to,
        total_revenue=int(total_revenue),
        total_transactions=int(total_transactions),
        total_gross_profit=sum(row.gross_profit for row in by_product),
        by_period=by_period,
        by_product=by_product,
        by_category=by_category,
    )


def dashboard(db: Session, today: date | None = None) -> DashboardOut:
    """Build everything FR-19 asks the dashboard to show."""
    today = today or today_local()

    totals_query = _completed(
        select(func.coalesce(func.sum(Sale.total), 0), func.count(Sale.id)).where(
            local_date(Sale.created_at) == today
        )
    )
    revenue_today, transactions_today = db.execute(totals_query).one()

    top_query = (
        _completed(
            select(
                Product.id,
                Product.name,
                func.coalesce(func.sum(SaleItem.qty), 0),
                func.coalesce(func.sum(SaleItem.subtotal), 0),
            )
            .select_from(Sale)
            .join(SaleItem, SaleItem.sale_id == Sale.id)
            .join(Product, Product.id == SaleItem.product_id)
            .where(local_date(Sale.created_at) == today)
        )
        .group_by(Product.id, Product.name)
        .order_by(func.coalesce(func.sum(SaleItem.qty), 0).desc(), Product.name)
        .limit(DASHBOARD_TOP_PRODUCTS)
    )
    top_products = [
        TopProduct(
            product_id=row[0], product_name=row[1], qty_sold=int(row[2]), revenue=int(row[3])
        )
        for row in db.execute(top_query).all()
    ]

    low_stock = [
        LowStockItem(
            product_id=product.id,
            sku=product.sku,
            product_name=product.name,
            stock=product.stock,
            min_stock=product.min_stock,
            unit=product.unit,
        )
        for product in low_stock_products(db)
    ]

    return DashboardOut(
        revenue_today=int(revenue_today),
        transactions_today=int(transactions_today),
        top_products_today=top_products,
        low_stock=low_stock,
        sales_last_7_days=revenue_by_day(db, today - timedelta(days=6), today),
        sales_last_30_days=revenue_by_day(db, today - timedelta(days=29), today),
    )

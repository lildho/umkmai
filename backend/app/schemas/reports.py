"""Report and dashboard schemas (FR-17, FR-19)."""

from datetime import date

from pydantic import BaseModel


class SalesByPeriodRow(BaseModel):
    """Revenue for one day."""

    day: date
    revenue: int
    transactions: int


class SalesByProductRow(BaseModel):
    """Revenue for one product over the selected range."""

    product_id: int
    product_name: str
    qty_sold: int
    revenue: int
    cost: int
    gross_profit: int


class SalesByCategoryRow(BaseModel):
    """Revenue for one category over the selected range."""

    category_id: int | None
    category_name: str
    qty_sold: int
    revenue: int


class SalesReportOut(BaseModel):
    """The sales report (FR-17): per period, per product and per category."""

    date_from: date
    date_to: date
    total_revenue: int
    total_transactions: int
    total_gross_profit: int
    by_period: list[SalesByPeriodRow]
    by_product: list[SalesByProductRow]
    by_category: list[SalesByCategoryRow]


class TopProduct(BaseModel):
    """A best-selling product on the dashboard."""

    product_id: int
    product_name: str
    qty_sold: int
    revenue: int


class LowStockItem(BaseModel):
    """A product at or below its minimum stock (FR-11)."""

    product_id: int
    sku: str
    product_name: str
    stock: int
    min_stock: int
    unit: str


class DashboardOut(BaseModel):
    """Everything FR-19 asks the dashboard to show."""

    revenue_today: int
    transactions_today: int
    top_products_today: list[TopProduct]
    low_stock: list[LowStockItem]
    sales_last_7_days: list[SalesByPeriodRow]
    sales_last_30_days: list[SalesByPeriodRow]

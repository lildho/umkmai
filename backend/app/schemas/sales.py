"""Sale schemas (FR-12 to FR-16)."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models import PaymentMethod, SaleStatus


class SaleItemIn(BaseModel):
    """One requested cart line. The price comes from the product, not the client."""

    product_id: int
    qty: int = Field(gt=0)


class SaleCreate(BaseModel):
    """Payload for saving a sale (FR-13).

    The client never sends prices or totals. They are read from the products
    inside the same transaction that decrements stock, so a tampered request
    cannot change what is charged or recorded.
    """

    items: list[SaleItemIn] = Field(min_length=1)
    payment_method: PaymentMethod


class SaleVoid(BaseModel):
    """Payload for voiding a sale (FR-16, priority S)."""

    reason: str = Field(min_length=3, max_length=500)


class SaleItemOut(BaseModel):
    """One line of a saved sale."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    product_id: int
    product_name: str | None = None
    qty: int
    unit_price: int
    unit_cost: int
    subtotal: int


class SaleOut(BaseModel):
    """A sale without its lines, for list views."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    invoice_no: str
    cashier_id: int | None
    cashier_name: str | None = None
    total: int
    payment_method: PaymentMethod
    status: SaleStatus
    void_reason: str | None
    created_at: datetime


class SaleDetailOut(SaleOut):
    """A sale with its lines (FR-15)."""

    items: list[SaleItemOut] = []

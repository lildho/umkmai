"""Stock movement schemas (FR-07, FR-08, FR-10)."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models import MovementType


class StockInIn(BaseModel):
    """Payload for recording incoming stock (FR-07)."""

    product_id: int
    qty: int = Field(gt=0, description="Quantity received. Must be positive.")
    reason: str | None = Field(default=None, max_length=500)


class StockAdjustIn(BaseModel):
    """Payload for a stock opname adjustment (FR-08).

    counted_qty is the quantity actually found on the shelf, and the reason is
    mandatory because an adjustment overrides the recorded history.
    """

    product_id: int
    counted_qty: int = Field(ge=0)
    reason: str = Field(min_length=3, max_length=500)


class StockMovementOut(BaseModel):
    """A stock movement as returned by the API."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    product_id: int
    product_name: str | None = None
    type: MovementType
    qty: int
    reason: str | None
    user_id: int | None
    user_name: str | None = None
    ref_sale_id: int | None
    created_at: datetime

"""Category and product schemas (FR-04 to FR-06)."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class CategoryCreate(BaseModel):
    """Payload for creating or renaming a category (FR-05)."""

    name: str = Field(min_length=1, max_length=80)


class CategoryOut(BaseModel):
    """A category as returned by the API."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str


class ProductCreate(BaseModel):
    """Payload for creating a product (FR-04).

    Money fields are whole Rupiah. Negative values are rejected here and again
    by database check constraints.
    """

    sku: str = Field(min_length=1, max_length=40)
    name: str = Field(min_length=1, max_length=160)
    category_id: int | None = None
    price: int = Field(ge=0)
    cost: int = Field(ge=0)
    unit: str = Field(default="pcs", min_length=1, max_length=20)
    min_stock: int = Field(default=0, ge=0)
    is_active: bool = True


class ProductUpdate(BaseModel):
    """Payload for changing a product. Every field is optional.

    Stock is deliberately absent: it only changes through the stock endpoints or
    a sale, so that every change leaves a movement row behind (FR-10).
    """

    sku: str | None = Field(default=None, min_length=1, max_length=40)
    name: str | None = Field(default=None, min_length=1, max_length=160)
    category_id: int | None = None
    price: int | None = Field(default=None, ge=0)
    cost: int | None = Field(default=None, ge=0)
    unit: str | None = Field(default=None, min_length=1, max_length=20)
    min_stock: int | None = Field(default=None, ge=0)
    is_active: bool | None = None


class ProductOut(BaseModel):
    """A product as returned by the API."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    sku: str
    name: str
    category_id: int | None
    category_name: str | None = None
    price: int
    cost: int
    unit: str
    stock: int
    min_stock: int
    is_active: bool
    is_low_stock: bool = False
    created_at: datetime

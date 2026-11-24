"""ORM models. Importing this package registers every table on Base.metadata."""

from app.models.enums import (
    AiQueryStatus,
    MovementType,
    PaymentMethod,
    SaleStatus,
    UserRole,
)
from app.models.tables import (
    AiQueryLog,
    Category,
    Product,
    Sale,
    SaleItem,
    StockMovement,
    User,
)

__all__ = [
    "AiQueryLog",
    "AiQueryStatus",
    "Category",
    "MovementType",
    "PaymentMethod",
    "Product",
    "Sale",
    "SaleItem",
    "SaleStatus",
    "StockMovement",
    "User",
    "UserRole",
]

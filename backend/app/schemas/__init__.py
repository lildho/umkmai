"""Pydantic request and response schemas."""

from app.schemas.auth import LoginRequest, UserOut
from app.schemas.catalog import (
    CategoryCreate,
    CategoryOut,
    ProductCreate,
    ProductOut,
    ProductUpdate,
)
from app.schemas.reports import (
    DashboardOut,
    LowStockItem,
    SalesByCategoryRow,
    SalesByPeriodRow,
    SalesByProductRow,
    SalesReportOut,
    TopProduct,
)
from app.schemas.sales import SaleCreate, SaleDetailOut, SaleItemIn, SaleItemOut, SaleOut
from app.schemas.stock import StockAdjustIn, StockInIn, StockMovementOut
from app.schemas.users import PasswordChange, PasswordReset, UserCreate, UserUpdate

__all__ = [
    "CategoryCreate",
    "CategoryOut",
    "DashboardOut",
    "LoginRequest",
    "LowStockItem",
    "PasswordChange",
    "PasswordReset",
    "ProductCreate",
    "ProductOut",
    "ProductUpdate",
    "SaleCreate",
    "SaleDetailOut",
    "SaleItemIn",
    "SaleItemOut",
    "SaleOut",
    "SalesByCategoryRow",
    "SalesByPeriodRow",
    "SalesByProductRow",
    "SalesReportOut",
    "StockAdjustIn",
    "StockInIn",
    "StockMovementOut",
    "TopProduct",
    "UserCreate",
    "UserOut",
    "UserUpdate",
]

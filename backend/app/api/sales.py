"""Sale endpoints (FR-12 to FR-16).

Both roles can ring up a sale, since the owner also works the till. Only the
owner can void one. A cashier only ever sees their own sales, which the service
layer enforces in the query.
"""

from datetime import date

from fastapi import APIRouter, Query, status

from app.core.deps import CurrentUser, DbSession, OwnerUser
from app.models import Sale
from app.schemas.sales import (
    SaleCreate,
    SaleDetailOut,
    SaleItemOut,
    SaleOut,
    SaleVoid,
)
from app.services import sales as sales_service

router = APIRouter(prefix="/sales", tags=["sales"])


def _to_sale_out(sale: Sale) -> SaleOut:
    """Map a sale to its list representation."""
    data = SaleOut.model_validate(sale)
    data.cashier_name = sale.cashier.name if sale.cashier else None
    return data


def _to_sale_detail(sale: Sale) -> SaleDetailOut:
    """Map a sale and its lines to the detail representation."""
    data = SaleDetailOut.model_validate(sale)
    data.cashier_name = sale.cashier.name if sale.cashier else None
    items = []
    for item in sale.items:
        line = SaleItemOut.model_validate(item)
        line.product_name = item.product.name if item.product else None
        items.append(line)
    data.items = items
    return data


@router.post("", response_model=SaleDetailOut, status_code=status.HTTP_201_CREATED)
def create_sale(payload: SaleCreate, db: DbSession, user: CurrentUser) -> SaleDetailOut:
    """Save a sale and decrement stock in one transaction (FR-13, FR-09, NFR-06).

    The commit here is the single transaction boundary. If any line fails its
    stock check, the service raises before this point and nothing is written.
    """
    sale = sales_service.create_sale(db, payload, user)
    db.commit()
    db.refresh(sale)
    return _to_sale_detail(sale)


@router.get("", response_model=list[SaleOut])
def list_sales(
    db: DbSession,
    user: CurrentUser,
    date_from: date | None = Query(default=None),
    date_to: date | None = Query(default=None),
    limit: int = Query(default=200, ge=1, le=1000),
) -> list[SaleOut]:
    """List sales the caller may see (FR-15)."""
    sales = sales_service.list_sales(
        db, viewer=user, date_from=date_from, date_to=date_to, limit=limit
    )
    return [_to_sale_out(sale) for sale in sales]


@router.get("/{sale_id}", response_model=SaleDetailOut)
def get_sale(sale_id: int, db: DbSession, user: CurrentUser) -> SaleDetailOut:
    """Fetch one sale with its lines (FR-15)."""
    return _to_sale_detail(sales_service.get_sale_for_viewer(db, sale_id, user))


@router.post("/{sale_id}/void", response_model=SaleDetailOut)
def void_sale(
    sale_id: int, payload: SaleVoid, db: DbSession, owner: OwnerUser
) -> SaleDetailOut:
    """Void a sale and return its stock (FR-16, priority S). Owner only."""
    sale = sales_service.void_sale(db, sale_id, payload.reason, owner)
    db.commit()
    db.refresh(sale)
    return _to_sale_detail(sale)

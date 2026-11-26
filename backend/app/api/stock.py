"""Stock endpoints (FR-07, FR-08, FR-10).

Recording stock is an owner action. The movement history is readable by both
roles, because a cashier needs to see stock levels (PRD section 3).
"""

from fastapi import APIRouter, Query, status

from app.core.deps import CurrentUser, DbSession, OwnerUser
from app.models import StockMovement
from app.schemas.stock import StockAdjustIn, StockInIn, StockMovementOut
from app.services import stock as stock_service

router = APIRouter(prefix="/stock", tags=["stock"])


def _to_movement_out(movement: StockMovement) -> StockMovementOut:
    """Add the product and user names to a movement row."""
    data = StockMovementOut.model_validate(movement)
    data.product_name = movement.product.name if movement.product else None
    data.user_name = movement.user.name if movement.user else None
    return data


@router.post("/in", response_model=StockMovementOut, status_code=status.HTTP_201_CREATED)
def stock_in(payload: StockInIn, db: DbSession, owner: OwnerUser) -> StockMovementOut:
    """Record incoming stock (FR-07). Owner only."""
    movement = stock_service.record_stock_in(db, payload, owner.id)
    db.commit()
    return _to_movement_out(movement)


@router.post("/adjust", response_model=StockMovementOut, status_code=status.HTTP_201_CREATED)
def stock_adjust(payload: StockAdjustIn, db: DbSession, owner: OwnerUser) -> StockMovementOut:
    """Record a stock opname adjustment with a mandatory reason (FR-08). Owner only."""
    movement = stock_service.record_adjustment(db, payload, owner.id)
    db.commit()
    return _to_movement_out(movement)


@router.get("/movements", response_model=list[StockMovementOut])
def list_movements(
    db: DbSession,
    _: CurrentUser,
    product_id: int | None = Query(default=None),
    limit: int = Query(default=200, ge=1, le=1000),
) -> list[StockMovementOut]:
    """Return the stock movement history (FR-10). Readable by both roles."""
    movements = stock_service.list_movements(db, product_id=product_id, limit=limit)
    return [_to_movement_out(movement) for movement in movements]

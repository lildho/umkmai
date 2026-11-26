"""Sale rules (FR-09, FR-12 to FR-16, NFR-06).

Saving a sale and decrementing stock happen in one database transaction. The
caller owns the transaction boundary: these functions flush but never commit,
so a failure anywhere leaves no partial sale behind.
"""

from datetime import date

from sqlalchemy import func, select, text
from sqlalchemy.orm import Session, selectinload

from app.core.timezones import today_local
from app.models import (
    MovementType,
    Product,
    Sale,
    SaleItem,
    SaleStatus,
    User,
    UserRole,
)
from app.schemas.sales import SaleCreate
from app.services.errors import (
    InsufficientStockError,
    NotFoundError,
    ValidationError,
)
from app.services.stock import apply_movement, lock_product

# Arbitrary constant used only to namespace the advisory lock that serialises
# invoice numbering. Any fixed value works; it must simply be the same
# everywhere in the application.
_INVOICE_LOCK_KEY = 827_314_905


def _next_invoice_no(db: Session) -> str:
    """Build the next invoice number for a day, as INV-YYYYMMDD-0001 (FR-13).

    The day is the shop calendar day in the business timezone, not the UTC day.
    The containers run in UTC, so numbering by the UTC day would stamp an
    evening sale with yesterday date while every screen showed today.

    A transaction-scoped advisory lock serialises the count-then-insert, so two
    simultaneous sales cannot be handed the same number. The lock is released
    when the transaction ends, whether it commits or rolls back.
    """
    db.execute(text("SELECT pg_advisory_xact_lock(:key)"), {"key": _INVOICE_LOCK_KEY})
    day = today_local()
    prefix = f"INV-{day:%Y%m%d}-"
    used = db.scalar(
        select(func.count(Sale.id)).where(Sale.invoice_no.like(f"{prefix}%"))
    )
    return f"{prefix}{(used or 0) + 1:04d}"


def create_sale(db: Session, payload: SaleCreate, cashier: User) -> Sale:
    """Save a sale and decrement stock atomically (FR-13, FR-09, FR-14, NFR-06).

    Prices and costs are read from the products under a row lock, so the client
    cannot influence what is charged. A sale is rejected outright if any line
    lacks stock, rather than being partly fulfilled.
    """
    # Merge repeated lines for the same product so that a cart listing an item
    # twice is checked against stock as one combined quantity.
    wanted: dict[int, int] = {}
    for line in payload.items:
        wanted[line.product_id] = wanted.get(line.product_id, 0) + line.qty

    # Lock in a deterministic order. Two concurrent sales touching the same two
    # products would otherwise be able to deadlock against each other.
    products: dict[int, Product] = {}
    for product_id in sorted(wanted):
        product = lock_product(db, product_id)
        if not product.is_active:
            raise ValidationError(f"Produk {product.name} sudah tidak aktif dan tidak bisa dijual.")
        products[product_id] = product

    # Check every line before changing anything, so the error message names the
    # first real problem instead of whichever line happened to be processed first.
    for product_id, qty in sorted(wanted.items()):
        product = products[product_id]
        if product.stock < qty:
            raise InsufficientStockError(product.name, qty, product.stock)

    sale = Sale(
        invoice_no=_next_invoice_no(db),
        cashier_id=cashier.id,
        total=0,
        payment_method=payload.payment_method,
        status=SaleStatus.COMPLETED,
    )
    db.add(sale)
    db.flush()

    total = 0
    for product_id, qty in sorted(wanted.items()):
        product = products[product_id]
        subtotal = product.price * qty
        total += subtotal
        db.add(
            SaleItem(
                sale_id=sale.id,
                product_id=product.id,
                qty=qty,
                unit_price=product.price,
                unit_cost=product.cost,
                subtotal=subtotal,
            )
        )
        apply_movement(
            db,
            product=product,
            movement_type=MovementType.OUT,
            delta=-qty,
            qty_recorded=qty,
            reason=f"Penjualan {sale.invoice_no}",
            user_id=cashier.id,
            ref_sale_id=sale.id,
        )

    sale.total = total
    db.flush()
    return sale


def void_sale(db: Session, sale_id: int, reason: str, user: User) -> Sale:
    """Void a sale and return its stock (FR-16, priority S).

    Only the owner may void, which the route enforces as well. Voiding is not a
    delete: the sale stays in the history with its reason, and the returned
    stock is recorded as a movement so the history still adds up.
    """
    sale = db.scalar(
        select(Sale).where(Sale.id == sale_id).options(selectinload(Sale.items)).with_for_update()
    )
    if sale is None:
        raise NotFoundError("Transaksi tidak ditemukan.")
    if sale.status == SaleStatus.VOIDED:
        raise ValidationError(f"Transaksi {sale.invoice_no} sudah dibatalkan sebelumnya.")

    for item in sorted(sale.items, key=lambda row: row.product_id):
        product = lock_product(db, item.product_id)
        apply_movement(
            db,
            product=product,
            movement_type=MovementType.VOID_RETURN,
            delta=item.qty,
            qty_recorded=item.qty,
            reason=f"Pembatalan {sale.invoice_no}: {reason}",
            user_id=user.id,
            ref_sale_id=sale.id,
        )

    sale.status = SaleStatus.VOIDED
    sale.void_reason = reason
    db.flush()
    return sale


def list_sales(
    db: Session,
    *,
    viewer: User,
    date_from: date | None = None,
    date_to: date | None = None,
    limit: int = 200,
) -> list[Sale]:
    """Return sales the viewer is allowed to see (FR-15).

    A cashier sees only their own sales. The restriction is applied here, in the
    query, not by filtering after the fact.
    """
    query = select(Sale).options(selectinload(Sale.cashier))
    if viewer.role != UserRole.OWNER:
        query = query.where(Sale.cashier_id == viewer.id)
    if date_from is not None:
        query = query.where(func.date(Sale.created_at) >= date_from)
    if date_to is not None:
        query = query.where(func.date(Sale.created_at) <= date_to)
    query = query.order_by(Sale.created_at.desc(), Sale.id.desc()).limit(limit)
    return list(db.scalars(query))


def get_sale_for_viewer(db: Session, sale_id: int, viewer: User) -> Sale:
    """Fetch one sale with its lines, respecting the viewer access rights (FR-15).

    A cashier asking for someone else sale gets the same not-found answer as for
    a sale that does not exist, so the endpoint does not confirm that an invoice
    belongs to another cashier.
    """
    sale = db.scalar(
        select(Sale)
        .where(Sale.id == sale_id)
        .options(
            selectinload(Sale.items).selectinload(SaleItem.product),
            selectinload(Sale.cashier),
        )
    )
    if sale is None:
        raise NotFoundError("Transaksi tidak ditemukan.")
    if viewer.role != UserRole.OWNER and sale.cashier_id != viewer.id:
        raise NotFoundError("Transaksi tidak ditemukan.")
    return sale

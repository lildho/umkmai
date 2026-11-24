#!/usr/bin/env python
# =============================================================================
# SYNTHETIC DATA GENERATOR  --  THIS SCRIPT PRODUCES FAKE DATA ONLY
#
# Every product, price, sale and user created here is invented by this script.
# None of it comes from a real business, a real customer or a real transaction.
# It exists so the application can be developed, tested and demonstrated.
# Do not present any figure produced by this script as a real business result.
#
# The random seed is fixed (RANDOM_SEED below), so every run of this script on
# the same date range produces exactly the same data. That makes demo figures
# reproducible and lets the AI evaluation in phase 4 compare against a stable
# database.
#
# Follows PRD section 8: ~30 culinary products in 4 categories, 60 days of
# sales with weekends busier than weekdays, a few products far more popular
# than the rest, and some products left low on stock so that the stock warning
# and restock features can be demonstrated.
# =============================================================================
"""Generate the synthetic seed data described in PRD section 8."""

from __future__ import annotations

import argparse
import random
import sys
from datetime import date, datetime, time, timedelta
from zoneinfo import ZoneInfo
from pathlib import Path

# The script lives in db/ but imports the application package. On the host that
# package sits in the sibling backend/ directory; inside the backend container
# the repository is not mounted whole and the package sits at /app. Look for the
# directory that actually contains it rather than assuming either layout.
_HERE = Path(__file__).resolve().parent
_CANDIDATES = (_HERE.parent / "backend", Path("/app"), _HERE.parent)
for _candidate in _CANDIDATES:
    if (_candidate / "app" / "__init__.py").is_file():
        sys.path.insert(0, str(_candidate))
        break
else:  # pragma: no cover - only hit on a broken checkout or mount
    raise SystemExit(
        "seed.py cannot find the application package. Looked in: "
        + ", ".join(str(c) for c in _CANDIDATES)
    )

from sqlalchemy import func, select  # noqa: E402
from sqlalchemy.orm import Session  # noqa: E402

from app.core.db import SessionLocal  # noqa: E402
from app.core.security import hash_password  # noqa: E402
from app.models import (  # noqa: E402
    Category,
    MovementType,
    PaymentMethod,
    Product,
    Sale,
    SaleItem,
    SaleStatus,
    StockMovement,
    User,
    UserRole,
)

# Sales are stamped in the business timezone, so the date shown on screen and
# the date inside the invoice number agree. Stamping them in UTC would place
# an evening sale on the following day.
BUSINESS_TZ = ZoneInfo("Asia/Jakarta")

RANDOM_SEED = 20261124
DEFAULT_DAYS = 60

# Demo accounts. These passwords are intentionally published in the README:
# they belong to a throwaway synthetic database, not to anything real.
DEMO_OWNER_EMAIL = "pemilik@kuliner.id"
DEMO_OWNER_PASSWORD = "pemilik12345"
DEMO_CASHIER_EMAIL = "kasir@kuliner.id"
DEMO_CASHIER_PASSWORD = "kasir12345"

CATEGORIES = ("Makanan", "Minuman", "Camilan", "Paket Hemat")

# (sku, name, category, price, cost, unit, min_stock, popularity weight)
# Popularity weight drives how often a product is picked for a sale, so a few
# items sell far more than the rest, as PRD section 8 asks for.
PRODUCTS: tuple[tuple[str, str, str, int, int, str, int, int], ...] = (
    ("KUL-MKN-01", "Nasi Ayam Sambal Matah", "Makanan", 32000, 16500, "porsi", 10, 9),
    ("KUL-MKN-02", "Nasi Goreng Kampung", "Makanan", 27000, 12000, "porsi", 10, 8),
    ("KUL-MKN-03", "Mie Goreng Rempah Nusantara", "Makanan", 25000, 11000, "porsi", 10, 7),
    ("KUL-MKN-04", "Ayam Geprek Sambal Bawang", "Makanan", 30000, 14000, "porsi", 10, 8),
    ("KUL-MKN-05", "Soto Ayam Bening", "Makanan", 28000, 13000, "porsi", 8, 5),
    ("KUL-MKN-06", "Rendang Daging Sapi", "Makanan", 45000, 24000, "porsi", 6, 4),
    ("KUL-MKN-07", "Gado-Gado Siram Kacang", "Makanan", 24000, 10500, "porsi", 8, 3),
    ("KUL-MKN-08", "Bakmi Ayam Jamur", "Makanan", 29000, 13500, "porsi", 8, 5),
    ("KUL-MNM-01", "Es Kopi Susu Gula Aren", "Minuman", 18000, 7500, "cup", 15, 10),
    ("KUL-MNM-02", "Kopi Hitam Tubruk", "Minuman", 12000, 4000, "cup", 12, 6),
    ("KUL-MNM-03", "Matcha Latte Cream", "Minuman", 24000, 11500, "cup", 10, 7),
    ("KUL-MNM-04", "Es Teh Manis Jumbo", "Minuman", 8000, 2500, "cup", 20, 9),
    ("KUL-MNM-05", "Jus Alpukat Susu", "Minuman", 22000, 10000, "cup", 8, 4),
    ("KUL-MNM-06", "Es Jeruk Peras", "Minuman", 13000, 5000, "cup", 12, 5),
    ("KUL-MNM-07", "Cappuccino Panas", "Minuman", 20000, 8500, "cup", 10, 5),
    ("KUL-MNM-08", "Thai Tea Original", "Minuman", 17000, 7000, "cup", 10, 6),
    ("KUL-MNM-09", "Air Mineral 600ml", "Minuman", 5000, 2800, "botol", 24, 7),
    ("KUL-CML-01", "Pisang Goreng Keju Karamel", "Camilan", 20000, 9000, "porsi", 10, 7),
    ("KUL-CML-02", "Tahu Crispy Sambal Kecap", "Camilan", 15000, 6000, "porsi", 10, 6),
    ("KUL-CML-03", "Dimsum Mentai Panggang", "Camilan", 25000, 13000, "porsi", 8, 5),
    ("KUL-CML-04", "Roti Bakar Srikaya", "Camilan", 16000, 6500, "porsi", 8, 4),
    ("KUL-CML-05", "Kentang Goreng Bumbu Balado", "Camilan", 18000, 7500, "porsi", 10, 6),
    ("KUL-CML-06", "Risoles Ragout Ayam", "Camilan", 12000, 5000, "pcs", 12, 4),
    ("KUL-CML-07", "Martabak Mini Cokelat", "Camilan", 22000, 10000, "porsi", 8, 3),
    ("KUL-CML-08", "Siomay Ikan Saus Kacang", "Camilan", 19000, 8500, "porsi", 8, 4),
    ("KUL-PKT-01", "Paket Nasi Ayam + Es Teh", "Paket Hemat", 36000, 17500, "paket", 10, 8),
    ("KUL-PKT-02", "Paket Mie Goreng + Es Jeruk", "Paket Hemat", 34000, 15000, "paket", 10, 6),
    ("KUL-PKT-03", "Paket Kopi Susu + Pisang Goreng", "Paket Hemat", 33000, 15500, "paket", 10, 7),
    ("KUL-PKT-04", "Paket Hemat Berdua", "Paket Hemat", 62000, 30000, "paket", 6, 4),
    ("KUL-PKT-05", "Paket Camilan Keluarga", "Paket Hemat", 55000, 26000, "paket", 6, 3),
)

# SKUs deliberately left at or below their minimum stock at the end of the run,
# so the low-stock warning (FR-11) and the restock recommendation (FR-23) both
# have something to show in a demo.
LOW_STOCK_SKUS = (
    "KUL-MNM-01",
    "KUL-MNM-04",
    "KUL-CML-03",
    "KUL-MKN-03",
    "KUL-PKT-04",
)

PAYMENT_WEIGHTS = (
    (PaymentMethod.CASH, 6),
    (PaymentMethod.QRIS_MANUAL, 3),
    (PaymentMethod.TRANSFER_MANUAL, 1),
)

# Transactions per day. Weekends are busier, as PRD section 8 requires.
WEEKDAY_SALES = (18, 32)
WEEKEND_SALES = (38, 60)
OPEN_HOUR = 8
CLOSE_HOUR = 21
VOID_PROBABILITY = 0.015


def log(message: str) -> None:
    """Print a progress line."""
    print(f"[seed] {message}")


def already_seeded(db: Session) -> bool:
    """True if the database already holds products or sales."""
    products = db.scalar(select(func.count(Product.id))) or 0
    sales = db.scalar(select(func.count(Sale.id))) or 0
    return products > 0 or sales > 0


def wipe(db: Session) -> None:
    """Delete all seeded rows, in an order the foreign keys allow."""
    log("Deleting existing data.")
    for model in (SaleItem, StockMovement, Sale, Product, Category, User):
        db.query(model).delete(synchronize_session=False)
    db.flush()


def create_users(db: Session) -> tuple[User, User]:
    """Create the demo owner and cashier accounts."""
    owner = User(
        name="Budi Santoso",
        email=DEMO_OWNER_EMAIL,
        password_hash=hash_password(DEMO_OWNER_PASSWORD),
        role=UserRole.OWNER,
        is_active=True,
    )
    cashier = User(
        name="Siti Rahma",
        email=DEMO_CASHIER_EMAIL,
        password_hash=hash_password(DEMO_CASHIER_PASSWORD),
        role=UserRole.CASHIER,
        is_active=True,
    )
    db.add_all([owner, cashier])
    db.flush()
    log(f"Created 2 users: {owner.email} (owner), {cashier.email} (cashier).")
    return owner, cashier


def create_catalogue(db: Session) -> dict[str, Product]:
    """Create the categories and products."""
    categories = {name: Category(name=name) for name in CATEGORIES}
    db.add_all(categories.values())
    db.flush()

    products: dict[str, Product] = {}
    for sku, name, category, price, cost, unit, min_stock, _weight in PRODUCTS:
        product = Product(
            sku=sku,
            name=name,
            category_id=categories[category].id,
            price=price,
            cost=cost,
            unit=unit,
            stock=0,
            min_stock=min_stock,
            is_active=True,
        )
        products[sku] = product
    db.add_all(products.values())
    db.flush()
    log(f"Created {len(categories)} categories and {len(products)} products.")
    return products


def opening_stock(
    db: Session, products: dict[str, Product], owner: User, start: datetime
) -> None:
    """Give every product an opening stock, recorded as an IN movement.

    Stock is set high enough to cover 60 days of sales, so the generated history
    never runs a product down to zero mid-period and distorts the sales pattern.
    """
    weights = {sku: weight for sku, _n, _c, _p, _co, _u, _m, weight in PRODUCTS}
    for sku, product in products.items():
        qty = 400 + weights[sku] * 120
        product.stock = qty
        db.add(
            StockMovement(
                product_id=product.id,
                type=MovementType.IN,
                qty=qty,
                reason="Stok awal (data sintetis)",
                user_id=owner.id,
                created_at=start,
            )
        )
    db.flush()
    log("Recorded opening stock for every product.")


def generate_sales(
    db: Session,
    products: dict[str, Product],
    owner: User,
    cashier: User,
    rng: random.Random,
    days: int,
    today: date,
) -> tuple[int, int, int]:
    """Generate the sales history. Returns (sales, items, voided)."""
    product_list = list(products.values())
    weights = [weight for _s, _n, _c, _p, _co, _u, _m, weight in PRODUCTS]
    payment_methods = [method for method, _w in PAYMENT_WEIGHTS]
    payment_weights = [weight for _m, weight in PAYMENT_WEIGHTS]

    now = datetime.now(BUSINESS_TZ)
    sale_count = 0
    item_count = 0
    void_count = 0
    invoice_by_day: dict[date, int] = {}

    for day_offset in range(days - 1, -1, -1):
        day = today - timedelta(days=day_offset)
        is_weekend = day.weekday() >= 5
        low, high = WEEKEND_SALES if is_weekend else WEEKDAY_SALES
        # On the current day, stop at the hour the shop has actually reached.
        last_hour = min(CLOSE_HOUR, now.hour) if day == today else CLOSE_HOUR
        if last_hour < OPEN_HOUR:
            continue
        for _ in range(rng.randint(low, high)):
            moment = datetime.combine(
                day,
                time(
                    hour=rng.randint(OPEN_HOUR, last_hour),
                    minute=rng.randint(0, 59),
                    second=rng.randint(0, 59),
                ),
                tzinfo=BUSINESS_TZ,
            )
            # Never generate a sale in the future: on the current day the shop
            # has only traded up to now.
            if moment > now:
                continue
            invoice_by_day[day] = invoice_by_day.get(day, 0) + 1
            invoice_no = f"INV-{day:%Y%m%d}-{invoice_by_day[day]:04d}"

            # Most baskets hold one or two lines, a few hold more.
            line_count = rng.choices((1, 2, 3, 4), weights=(45, 33, 16, 6))[0]
            chosen = rng.choices(product_list, weights=weights, k=line_count)

            lines: dict[int, int] = {}
            for product in chosen:
                lines[product.id] = lines.get(product.id, 0) + rng.choices(
                    (1, 2, 3), weights=(70, 24, 6)
                )[0]

            by_id = {product.id: product for product in product_list}
            affordable = {
                pid: qty for pid, qty in lines.items() if by_id[pid].stock >= qty
            }
            if not affordable:
                continue

            voided = rng.random() < VOID_PROBABILITY
            sale = Sale(
                invoice_no=invoice_no,
                cashier_id=rng.choice([cashier.id, cashier.id, owner.id]),
                total=0,
                payment_method=rng.choices(payment_methods, weights=payment_weights)[0],
                status=SaleStatus.VOIDED if voided else SaleStatus.COMPLETED,
                void_reason="Pesanan dibatalkan pembeli (data sintetis)" if voided else None,
                created_at=moment,
            )
            db.add(sale)
            db.flush()

            total = 0
            for product_id, qty in affordable.items():
                product = by_id[product_id]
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
                product.stock -= qty
                db.add(
                    StockMovement(
                        product_id=product.id,
                        type=MovementType.OUT,
                        qty=qty,
                        reason=f"Penjualan {invoice_no}",
                        user_id=sale.cashier_id,
                        ref_sale_id=sale.id,
                        created_at=moment,
                    )
                )
                item_count += 1

                # A voided sale returns its stock, exactly as the void endpoint does.
                if voided:
                    product.stock += qty
                    db.add(
                        StockMovement(
                            product_id=product.id,
                            type=MovementType.VOID_RETURN,
                            qty=qty,
                            reason=f"Pembatalan {invoice_no} (data sintetis)",
                            user_id=owner.id,
                            ref_sale_id=sale.id,
                            created_at=moment + timedelta(minutes=5),
                        )
                    )

            sale.total = total
            sale_count += 1
            if voided:
                void_count += 1

        db.flush()

    return sale_count, item_count, void_count


def force_low_stock(db: Session, products: dict[str, Product], owner: User) -> None:
    """Bring selected products down to or below their minimum stock.

    Done as an explicit adjustment so the movement history still explains the
    final figure, instead of a stock level appearing out of nowhere.
    """
    now = datetime.now(BUSINESS_TZ)
    for index, sku in enumerate(LOW_STOCK_SKUS):
        product = products[sku]
        # Alternate between just-below and clearly-critical.
        target = max(0, product.min_stock - (1 if index % 2 == 0 else product.min_stock))
        delta = target - product.stock
        if delta == 0:
            continue
        product.stock = target
        db.add(
            StockMovement(
                product_id=product.id,
                type=MovementType.ADJUST,
                qty=delta,
                reason="Penyesuaian stok opname akhir periode (data sintetis)",
                user_id=owner.id,
                created_at=now,
            )
        )
    db.flush()
    log(f"Forced {len(LOW_STOCK_SKUS)} products to low stock for the demo.")


def main() -> int:
    """Entry point."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--days", type=int, default=DEFAULT_DAYS, help="Days of sales history to generate."
    )
    parser.add_argument(
        "--reset",
        action="store_true",
        help="Delete existing data first. Without this flag a non-empty database is left alone.",
    )
    args = parser.parse_args()

    print(__doc__)
    print("*** The data below is SYNTHETIC. It is not real business data. ***")

    rng = random.Random(RANDOM_SEED)
    # The business day, not the container UTC day. Mixing the two would make the
    # generator skip the most recent days, because it compares this against a
    # Jakarta clock when deciding how far the current day has traded.
    today = datetime.now(BUSINESS_TZ).date()

    with SessionLocal() as db:
        if already_seeded(db):
            if not args.reset:
                log("Database already contains data. Re-run with --reset to replace it.")
                return 1
            wipe(db)

        owner, cashier = create_users(db)
        products = create_catalogue(db)
        start = datetime.combine(
            today - timedelta(days=args.days), time(hour=OPEN_HOUR), tzinfo=BUSINESS_TZ
        )
        opening_stock(db, products, owner, start)

        log(f"Generating {args.days} days of sales (seed {RANDOM_SEED}).")
        sales, items, voided = generate_sales(
            db, products, owner, cashier, rng, args.days, today
        )
        force_low_stock(db, products, owner)

        db.commit()

    log(f"Done. {sales} sales ({voided} voided), {items} sale lines.")
    log("Demo accounts:")
    log(f"  owner   {DEMO_OWNER_EMAIL} / {DEMO_OWNER_PASSWORD}")
    log(f"  cashier {DEMO_CASHIER_EMAIL} / {DEMO_CASHIER_PASSWORD}")
    log("Reminder: every row above is synthetic.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

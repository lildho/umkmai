"""Read-only views for the AI assistant, and the SELECT grants on them.

Revision ID: 0002_ai_views_and_grants
Revises: 0001_initial_schema
Create Date: 2026-11-24

NFR-02 and PRD section 6: the AI assistant may read exactly three views and
nothing else. The views are created here, after the tables exist. The login
role itself is created by db/init/01-ai-role.sh when Postgres initialises.

The views deliberately expose no column from the users table other than the
cashier display name, and no password hash, email or id.
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0002_ai_views_and_grants"
down_revision: str | None = "0001_initial_schema"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

AI_ROLE = "umkm_ai"
VIEWS = ("v_sales_flat", "v_stock_current", "v_stock_movements")

V_SALES_FLAT = """
CREATE OR REPLACE VIEW v_sales_flat AS
SELECT
    s.id            AS sale_id,
    s.invoice_no    AS invoice_no,
    s.created_at    AS sold_at,
    u.name          AS cashier_name,
    s.payment_method AS payment_method,
    s.status        AS status,
    p.name          AS product_name,
    c.name          AS category_name,
    si.qty          AS qty,
    si.unit_price   AS unit_price,
    si.unit_cost    AS unit_cost,
    si.subtotal     AS subtotal
FROM sales s
JOIN sale_items si ON si.sale_id = s.id
JOIN products p ON p.id = si.product_id
LEFT JOIN categories c ON c.id = p.category_id
LEFT JOIN users u ON u.id = s.cashier_id;
"""

V_STOCK_CURRENT = """
CREATE OR REPLACE VIEW v_stock_current AS
SELECT
    p.id        AS product_id,
    p.sku       AS sku,
    p.name      AS product_name,
    c.name      AS category_name,
    p.stock     AS stock,
    p.min_stock AS min_stock,
    p.unit      AS unit,
    p.is_active AS is_active
FROM products p
LEFT JOIN categories c ON c.id = p.category_id;
"""

V_STOCK_MOVEMENTS = """
CREATE OR REPLACE VIEW v_stock_movements AS
SELECT
    p.name       AS product_name,
    sm.type      AS type,
    sm.qty       AS qty,
    sm.reason    AS reason,
    sm.created_at AS created_at
FROM stock_movements sm
JOIN products p ON p.id = sm.product_id;
"""


def upgrade() -> None:
    op.execute(V_SALES_FLAT)
    op.execute(V_STOCK_CURRENT)
    op.execute(V_STOCK_MOVEMENTS)

    # The role is created by the Postgres init script, which does not run on a
    # database that already had a data directory, and does not run at all in the
    # test database. Grant only when the role is actually there, so the
    # migration works in both cases instead of failing on a missing role.
    op.execute(
        f"""
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '{AI_ROLE}') THEN
    REVOKE ALL ON ALL TABLES IN SCHEMA public FROM {AI_ROLE};
    GRANT SELECT ON {", ".join(VIEWS)} TO {AI_ROLE};
  ELSE
    RAISE NOTICE 'Role {AI_ROLE} not found, skipping AI grants.';
  END IF;
END
$$;
"""
    )


def downgrade() -> None:
    op.execute(
        f"""
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '{AI_ROLE}') THEN
    REVOKE ALL ON {", ".join(VIEWS)} FROM {AI_ROLE};
  END IF;
END
$$;
"""
    )
    for view in reversed(VIEWS):
        op.execute(f"DROP VIEW IF EXISTS {view};")

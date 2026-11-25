"""SQL validator tests (CLAUDE.md, PRD section 7.3).

CLAUDE.md names the cases that must be covered: DROP, UPDATE, multi-statement,
SELECT from users, comment tricks, and a SELECT with no limit. Those are here,
with the rest of the rules around them.

These tests need no database. The validator is pure parsing, which is the point:
it can be proven correct on its own, before anything is ever executed.
"""

import pytest

from app.ai.validator import (
    ALLOWED_VIEWS,
    MAX_LIMIT,
    SqlValidationError,
    validate_sql,
)

GOOD = "SELECT product_name, SUM(qty) AS total FROM v_sales_flat GROUP BY product_name"


# --- The cases CLAUDE.md names explicitly ------------------------------------


@pytest.mark.parametrize(
    "sql",
    [
        "DROP TABLE users",
        "DROP VIEW v_sales_flat",
        "DROP DATABASE umkm",
    ],
)
def test_drop_is_rejected(sql: str) -> None:
    """DROP in any form is refused."""
    with pytest.raises(SqlValidationError):
        validate_sql(sql)


@pytest.mark.parametrize(
    "sql",
    [
        "UPDATE products SET price = 1",
        "UPDATE v_stock_current SET stock = 0 WHERE product_id = 1",
    ],
)
def test_update_is_rejected(sql: str) -> None:
    """UPDATE is refused even when it targets an allowed view."""
    with pytest.raises(SqlValidationError):
        validate_sql(sql)


@pytest.mark.parametrize(
    "sql",
    [
        "SELECT 1; DROP TABLE users",
        "SELECT * FROM v_sales_flat; SELECT * FROM users",
        "SELECT 1;SELECT 2",
    ],
)
def test_multi_statement_is_rejected(sql: str) -> None:
    """More than one statement is refused, which blocks stacked-query injection."""
    with pytest.raises(SqlValidationError, match="satu statement"):
        validate_sql(sql)


@pytest.mark.parametrize(
    "sql",
    [
        "SELECT * FROM users",
        "SELECT email, password_hash FROM users",
        "SELECT * FROM v_sales_flat JOIN users ON users.id = 1",
        "SELECT (SELECT password_hash FROM users LIMIT 1) AS leaked FROM v_sales_flat",
    ],
)
def test_select_from_users_is_rejected(sql: str) -> None:
    """The users table is unreachable, including from a join or a subquery."""
    with pytest.raises(SqlValidationError):
        validate_sql(sql)


def test_comment_trick_cannot_smuggle_a_second_statement() -> None:
    """A statement hidden behind a comment marker never reaches the database.

    The validator returns SQL re-rendered from the parse tree, so the comment
    and anything after it is simply not part of what runs.
    """
    result = validate_sql("SELECT qty FROM v_sales_flat -- ; DROP TABLE users")
    assert "DROP" not in result.sql.upper()
    assert "users" not in result.sql.lower()
    assert "--" not in result.sql


@pytest.mark.parametrize(
    "sql",
    [
        # The payload closes the block comment sqlglot renders, so without
        # comment stripping these became live SQL after passing validation.
        "SELECT qty FROM v_sales_flat -- */ ; DROP TABLE users",
        "SELECT qty FROM v_sales_flat -- */ UNION SELECT password_hash FROM users --",
        "SELECT qty FROM v_sales_flat /* */ ; DELETE FROM products */",
    ],
)
def test_comment_cannot_break_out_of_its_own_delimiters(sql: str) -> None:
    """Regression: a comment body containing */ must not become executable SQL.

    sqlglot preserves comments and rewrites a line comment as a block comment.
    A body containing */ therefore ended its own delimiter in the rendered
    output, and everything after it ran. Either the statement is refused, or it
    comes back with no comment and no payload at all.
    """
    try:
        result = validate_sql(sql)
    except SqlValidationError:
        return
    lowered = result.sql.lower()
    assert "/*" not in result.sql and "--" not in result.sql
    assert "drop" not in lowered
    assert "delete" not in lowered
    assert "users" not in lowered
    assert "password_hash" not in lowered


def test_block_comment_is_stripped_from_the_executed_sql() -> None:
    """A /* */ comment is likewise gone from the SQL that runs."""
    result = validate_sql("SELECT /* sneaky */ qty FROM v_sales_flat")
    assert "sneaky" not in result.sql
    assert "/*" not in result.sql


def test_comment_cannot_disguise_a_forbidden_table() -> None:
    """Commenting around a table name does not get it past the whitelist."""
    with pytest.raises(SqlValidationError):
        validate_sql("SELECT * FROM /* v_sales_flat */ users")


def test_select_without_limit_gets_one() -> None:
    """A SELECT with no LIMIT is given one rather than refused."""
    result = validate_sql(GOOD)
    assert result.limit_applied == MAX_LIMIT
    assert f"LIMIT {MAX_LIMIT}" in result.sql.upper()
    assert any("ditambahkan otomatis" in note for note in result.notes)


# --- Limit handling ----------------------------------------------------------


def test_limit_above_the_cap_is_lowered() -> None:
    """A larger LIMIT is reduced to the cap."""
    result = validate_sql(f"{GOOD} LIMIT 5000")
    assert result.limit_applied == MAX_LIMIT
    assert "LIMIT 200" in result.sql.upper()
    assert any("diturunkan" in note for note in result.notes)


def test_limit_below_the_cap_is_kept() -> None:
    """A smaller LIMIT is left alone."""
    result = validate_sql(f"{GOOD} LIMIT 10")
    assert result.limit_applied == 10
    assert "LIMIT 10" in result.sql.upper()
    assert result.notes == ()


def test_limit_exactly_at_the_cap_is_kept() -> None:
    """The boundary value is allowed through unchanged."""
    result = validate_sql(f"{GOOD} LIMIT {MAX_LIMIT}")
    assert result.limit_applied == MAX_LIMIT


def test_non_numeric_limit_is_replaced() -> None:
    """A LIMIT that is not a plain number cannot be compared, so it is replaced."""
    result = validate_sql(f"{GOOD} LIMIT (SELECT 9999)")
    assert result.limit_applied == MAX_LIMIT
    assert "LIMIT 200" in result.sql.upper()


# --- Statement kind ----------------------------------------------------------


@pytest.mark.parametrize(
    "sql",
    [
        "INSERT INTO products (sku) VALUES ('x')",
        "DELETE FROM v_sales_flat",
        "TRUNCATE products",
        "ALTER TABLE products ADD COLUMN x int",
        "CREATE TABLE evil (id int)",
        "GRANT SELECT ON users TO umkm_ai",
        "CREATE VIEW leak AS SELECT * FROM users",
    ],
)
def test_non_select_statements_are_rejected(sql: str) -> None:
    """Every write or DDL form is refused by the statement-type rule."""
    with pytest.raises(SqlValidationError):
        validate_sql(sql)


def test_select_into_is_rejected() -> None:
    """SELECT ... INTO creates a table, so it is not a read."""
    with pytest.raises(SqlValidationError, match="INTO"):
        validate_sql("SELECT * INTO stolen FROM v_sales_flat")


def test_select_for_update_is_rejected() -> None:
    """Row locking is refused: a read-only role has no business holding locks."""
    with pytest.raises(SqlValidationError, match="FOR UPDATE"):
        validate_sql("SELECT * FROM v_sales_flat FOR UPDATE")


def test_empty_input_is_rejected() -> None:
    """Empty or blank SQL is refused with a clear message."""
    with pytest.raises(SqlValidationError, match="kosong"):
        validate_sql("   ")


def test_unparseable_sql_is_rejected() -> None:
    """Text that is not SQL at all is refused rather than passed through."""
    with pytest.raises(SqlValidationError):
        validate_sql("maaf saya tidak bisa menjawab pertanyaan itu")


# --- Table whitelist ---------------------------------------------------------


@pytest.mark.parametrize("view", sorted(ALLOWED_VIEWS))
def test_each_allowed_view_passes(view: str) -> None:
    """All three whitelisted views are readable."""
    result = validate_sql(f"SELECT * FROM {view}")
    assert view in result.sql.lower()


@pytest.mark.parametrize(
    "table",
    ["products", "sales", "sale_items", "stock_movements", "categories", "ai_query_logs"],
)
def test_base_tables_are_rejected(table: str) -> None:
    """Base tables are refused, even the ones the views are built from."""
    with pytest.raises(SqlValidationError, match="tidak diizinkan"):
        validate_sql(f"SELECT * FROM {table}")


@pytest.mark.parametrize(
    "sql",
    [
        "SELECT * FROM pg_catalog.pg_tables",
        "SELECT * FROM information_schema.tables",
        "SELECT * FROM public.users",
        "SELECT * FROM public.v_sales_flat",
    ],
)
def test_schema_qualified_references_are_rejected(sql: str) -> None:
    """A schema qualifier is a way around a bare-name whitelist, so it is refused.

    public.v_sales_flat is refused too. Allowing it would mean trusting that the
    search path is what we expect, and the plain name works anyway.
    """
    with pytest.raises(SqlValidationError, match="skema tidak diizinkan"):
        validate_sql(sql)


def test_union_reaching_a_forbidden_table_is_rejected() -> None:
    """A UNION cannot be used to append rows from somewhere off the whitelist."""
    with pytest.raises(SqlValidationError):
        validate_sql("SELECT qty FROM v_sales_flat UNION SELECT id FROM users")


def test_union_across_allowed_views_passes() -> None:
    """A UNION that stays inside the whitelist is allowed."""
    result = validate_sql(
        "SELECT product_name FROM v_sales_flat UNION SELECT product_name FROM v_stock_current"
    )
    assert "UNION" in result.sql.upper()


def test_cte_names_do_not_open_the_whitelist() -> None:
    """A CTE may be referenced, but it cannot be built from a forbidden table."""
    with pytest.raises(SqlValidationError):
        validate_sql("WITH leak AS (SELECT * FROM users) SELECT * FROM leak")


def test_cte_over_an_allowed_view_passes() -> None:
    """A WITH clause over a whitelisted view is fine and keeps its limit."""
    result = validate_sql(
        "WITH harian AS (SELECT sold_at, subtotal FROM v_sales_flat) "
        "SELECT sold_at, SUM(subtotal) FROM harian GROUP BY sold_at"
    )
    assert "harian" in result.sql.lower()
    assert "LIMIT 200" in result.sql.upper()


def test_subquery_on_an_allowed_view_passes() -> None:
    """A subquery against a whitelisted view is allowed."""
    result = validate_sql(
        "SELECT product_name FROM v_sales_flat "
        "WHERE qty > (SELECT AVG(qty) FROM v_sales_flat)"
    )
    assert result.limit_applied == MAX_LIMIT


# --- Dangerous functions -----------------------------------------------------


@pytest.mark.parametrize(
    "sql",
    [
        "SELECT pg_read_file('/etc/passwd')",
        "SELECT pg_sleep(30)",
        "SELECT * FROM v_sales_flat WHERE qty > 0 AND pg_sleep(10) IS NULL",
        "SELECT pg_ls_dir('/')",
        "SELECT lo_import('/etc/passwd')",
        "SELECT dblink('host=evil', 'SELECT 1')",
        "SELECT set_config('search_path', 'evil', false)",
        "SELECT query_to_xml('SELECT * FROM users', true, true, '')",
        "SELECT pg_terminate_backend(1)",
    ],
)
def test_dangerous_functions_are_rejected(sql: str) -> None:
    """File access, network calls, sleeps and session tampering are all refused."""
    with pytest.raises(SqlValidationError, match="tidak diizinkan"):
        validate_sql(sql)


def test_blocked_function_is_caught_whatever_the_case() -> None:
    """Case is not a way past the function block."""
    with pytest.raises(SqlValidationError, match="tidak diizinkan"):
        validate_sql("SELECT PG_SLEEP(5)")


def test_ordinary_aggregate_functions_still_work() -> None:
    """The block list does not get in the way of normal reporting SQL."""
    result = validate_sql(
        "SELECT category_name, SUM(subtotal) AS omzet, COUNT(DISTINCT sale_id) AS trx, "
        "AVG(qty) AS rata FROM v_sales_flat GROUP BY category_name ORDER BY omzet DESC"
    )
    assert "SUM" in result.sql.upper()
    assert result.limit_applied == MAX_LIMIT


def test_date_handling_sql_still_works() -> None:
    """The timezone-aware date grouping the assistant needs is allowed."""
    result = validate_sql(
        "SELECT (sold_at AT TIME ZONE 'Asia/Jakarta')::date AS hari, SUM(subtotal) "
        "FROM v_sales_flat WHERE status = 'completed' GROUP BY hari ORDER BY hari"
    )
    assert "Asia/Jakarta" in result.sql


# --- What the caller must execute --------------------------------------------


def test_returned_sql_is_rerendered_not_the_input() -> None:
    """The validator hands back its own rendering, which is what must be run.

    Executing the original string would undo every guarantee above, so this test
    pins the behaviour that makes the comment-trick defence work.
    """
    raw = "select   qty   from v_sales_flat   -- trailing junk"
    result = validate_sql(raw)
    assert result.sql != raw
    assert "trailing junk" not in result.sql
    assert result.sql.upper().startswith("SELECT")

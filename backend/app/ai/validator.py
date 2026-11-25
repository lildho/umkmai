"""SQL validator for the AI assistant (PRD section 7.3, CLAUDE.md).

This is the second of three defences. The first is intent classification, the
third is the read-only database role that holds SELECT on three views and
nothing else. This layer assumes the first has already been fooled and the
model has produced hostile SQL anyway.

The rules, from CLAUDE.md:
  - exactly one statement
  - SELECT only
  - whitelisted views only
  - dangerous functions blocked
  - LIMIT forced to at most 200

Two design choices matter for safety:

1. The validator returns SQL that sqlglot re-rendered from the parse tree, not
   the string the model produced, and every comment is stripped from the tree
   before rendering. The caller must execute the returned SQL, never the
   original.

   Stripping is not tidiness, it closes a hole. sqlglot preserves comments and
   rewrites a line comment as a block comment, so an input ending
   `-- */ ; DROP TABLE users` renders as `/* */ ; DROP TABLE users */`: the
   `*/` inside the body closes the comment early and the payload becomes a
   live second statement, after validation has already passed. Removing
   comments entirely removes the class of problem, and they carry nothing the
   database needs.

2. Table references are resolved against the whitelist *and* against CTE names
   defined in the same query, so a WITH clause cannot be used to alias a base
   table into something that looks allowed.
"""

from __future__ import annotations

from dataclasses import dataclass

import sqlglot
from sqlglot import exp

DIALECT = "postgres"

# The only relations the assistant may read. These are the three views from
# PRD section 6, and they are the same three the umkm_ai database role is
# granted SELECT on.
ALLOWED_VIEWS: frozenset[str] = frozenset(
    {"v_sales_flat", "v_stock_current", "v_stock_movements"}
)

MAX_LIMIT = 200

# Functions that read files, reach the network, run shell commands, change
# session state, or stall the connection. Blocked by name regardless of how
# they are schema-qualified or cased.
BLOCKED_FUNCTIONS: frozenset[str] = frozenset(
    {
        # File and large-object access
        "pg_read_file",
        "pg_read_binary_file",
        "pg_ls_dir",
        "pg_stat_file",
        "lo_import",
        "lo_export",
        "lo_get",
        "lo_put",
        # Network and external execution
        "dblink",
        "dblink_exec",
        "dblink_connect",
        "pg_execute_server_program",
        # Denial of service
        "pg_sleep",
        "pg_sleep_for",
        "pg_sleep_until",
        "pg_terminate_backend",
        "pg_cancel_backend",
        # Session and configuration tampering
        "set_config",
        "current_setting",
        "pg_reload_conf",
        "pg_rotate_logfile",
        # Query reflection, a route to data outside the views
        "query_to_xml",
        "query_to_xmlschema",
        "database_to_xml",
        "table_to_xml",
        # Privilege and catalogue probing
        "has_table_privilege",
        "pg_get_userbyid",
        "pg_read_all_data",
    }
)


class SqlValidationError(Exception):
    """Raised when generated SQL breaks a rule. The message is shown to the user."""


@dataclass(frozen=True)
class ValidationResult:
    """The SQL that is safe to run, plus what the validator changed."""

    sql: str
    limit_applied: int
    notes: tuple[str, ...]


def _single_statement(raw: str) -> exp.Expression:
    """Parse and insist on exactly one statement."""
    if not raw or not raw.strip():
        raise SqlValidationError("Query kosong.")

    try:
        statements = sqlglot.parse(raw, dialect=DIALECT)
    except Exception as caught:  # sqlglot raises several parse error types
        raise SqlValidationError(f"SQL tidak dapat diurai: {caught}") from caught

    # A trailing semicolon parses as a trailing None, which is not a statement.
    real = [statement for statement in statements if statement is not None]
    if not real:
        raise SqlValidationError("Query kosong.")
    if len(real) > 1:
        raise SqlValidationError(
            f"Hanya satu statement yang diizinkan, ditemukan {len(real)}."
        )
    return real[0]


def _require_select(statement: exp.Expression) -> None:
    """Reject anything that is not a read.

    Checked by type rather than by keyword, so INSERT, UPDATE, DELETE, DROP,
    ALTER, CREATE, TRUNCATE, GRANT, COPY and the rest are all refused by the
    same rule, including forms this code has never seen.
    """
    if isinstance(statement, exp.Select):
        return
    # A top-level WITH or a parenthesised/compound SELECT is still a read.
    if isinstance(statement, exp.Subquery | exp.Union | exp.Except | exp.Intersect):
        return
    kind = type(statement).__name__.upper()
    raise SqlValidationError(
        f"Hanya perintah SELECT yang diizinkan. Perintah {kind} ditolak."
    )


def _reject_write_clauses(statement: exp.Expression) -> None:
    """Reject read-shaped statements that still write or lock.

    SELECT ... INTO creates a table, and SELECT ... FOR UPDATE takes row locks
    against a role that has no business holding them.
    """
    if statement.find(exp.Into) is not None:
        raise SqlValidationError("SELECT ... INTO tidak diizinkan.")
    if statement.find(exp.Lock) is not None:
        raise SqlValidationError("Penguncian baris seperti FOR UPDATE tidak diizinkan.")


def _cte_names(statement: exp.Expression) -> set[str]:
    """Names defined by WITH clauses anywhere in the statement."""
    names: set[str] = set()
    for cte in statement.find_all(exp.CTE):
        alias = cte.alias_or_name
        if alias:
            names.add(alias.lower())
    return names


def _check_tables(statement: exp.Expression) -> None:
    """Every relation must be a whitelisted view or a CTE from this query."""
    defined = _cte_names(statement)

    for table in statement.find_all(exp.Table):
        name = (table.name or "").lower()
        if not name:
            continue

        # A schema qualifier is a way to dodge a bare-name whitelist, so any
        # qualified reference is refused outright.
        if table.db or table.catalog:
            qualified = ".".join(
                part for part in (table.catalog, table.db, table.name) if part
            )
            raise SqlValidationError(
                f"Referensi tabel dengan skema tidak diizinkan: {qualified}."
            )

        if name in defined:
            continue
        if name not in ALLOWED_VIEWS:
            allowed = ", ".join(sorted(ALLOWED_VIEWS))
            raise SqlValidationError(
                f"Tabel atau view {name} tidak diizinkan. "
                f"Hanya boleh membaca: {allowed}."
            )


def _check_functions(statement: exp.Expression) -> None:
    """Block the dangerous function list, however it is written."""
    for node in statement.find_all(exp.Anonymous):
        name = (node.this or "")
        if isinstance(name, str) and name.lower() in BLOCKED_FUNCTIONS:
            raise SqlValidationError(f"Fungsi {name} tidak diizinkan.")

    # Functions sqlglot models as their own node types carry a sql_name, so
    # check those too rather than trusting that everything is Anonymous.
    for node in statement.find_all(exp.Func):
        try:
            name = node.sql_name()
        except Exception:  # noqa: BLE001 - some nodes have no stable name
            continue
        if isinstance(name, str) and name.lower() in BLOCKED_FUNCTIONS:
            raise SqlValidationError(f"Fungsi {name} tidak diizinkan.")


def _apply_limit(statement: exp.Expression) -> tuple[exp.Expression, int, list[str]]:
    """Force a LIMIT of at most MAX_LIMIT rows."""
    notes: list[str] = []

    # A compound query (UNION and friends) carries its limit on the outside.
    limit = statement.args.get("limit")

    if limit is None:
        statement = statement.limit(MAX_LIMIT, dialect=DIALECT, copy=False)
        notes.append(f"LIMIT {MAX_LIMIT} ditambahkan otomatis.")
        return statement, MAX_LIMIT, notes

    expression = limit.expression
    current: int | None = None
    if isinstance(expression, exp.Literal) and expression.is_int:
        current = int(expression.name)

    if current is None:
        # A non-literal limit cannot be compared, so replace it with the cap.
        statement = statement.limit(MAX_LIMIT, dialect=DIALECT, copy=False)
        notes.append(f"LIMIT tidak berupa angka, diganti menjadi {MAX_LIMIT}.")
        return statement, MAX_LIMIT, notes

    if current > MAX_LIMIT:
        statement = statement.limit(MAX_LIMIT, dialect=DIALECT, copy=False)
        notes.append(f"LIMIT {current} diturunkan menjadi {MAX_LIMIT}.")
        return statement, MAX_LIMIT, notes

    return statement, current, notes


def _strip_comments(statement: exp.Expression) -> None:
    """Remove every comment from the parse tree, in place.

    sqlglot keeps comments and re-renders a line comment as a block comment. A
    comment body containing `*/` therefore closes its own delimiter in the
    output, and whatever follows becomes executable SQL that the validator has
    already waved through. Comments mean nothing to the database here, so the
    safe move is to drop all of them rather than try to escape them.
    """
    for node in statement.walk():
        if node.comments:
            node.comments = None


def validate_sql(raw: str) -> ValidationResult:
    """Validate generated SQL and return a safe, re-rendered statement.

    Raises SqlValidationError with an Indonesian message on any violation. The
    caller must run `result.sql`, never the string passed in.
    """
    statement = _single_statement(raw)
    _strip_comments(statement)
    _require_select(statement)
    _reject_write_clauses(statement)
    _check_tables(statement)
    _check_functions(statement)
    statement, limit_applied, notes = _apply_limit(statement)

    # Re-rendered from a comment-free parse tree, so nothing outside the
    # validated query survives into what actually runs.
    safe_sql = statement.sql(dialect=DIALECT, pretty=False, comments=False)
    if "/*" in safe_sql or "--" in safe_sql:
        # Belt and braces: never hand back SQL that still carries a comment.
        raise SqlValidationError("SQL masih mengandung komentar setelah dibersihkan.")
    return ValidationResult(sql=safe_sql, limit_applied=limit_applied, notes=tuple(notes))

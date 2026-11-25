"""Run validated SQL through the read-only database role (PRD section 7.3, NFR-02).

This is the third defence. The first two are intent classification and the SQL
validator; both run in this process and could in principle be defeated by a
bug. This one is enforced by PostgreSQL: the umkm_ai role holds SELECT on three
views and nothing else, so even a perfect bypass of the earlier layers cannot
read the users table or change a row.

The engine here is separate from the application engine on purpose. The
application connects as the owner of the schema; nothing from the assistant
ever borrows that connection.
"""

from __future__ import annotations

import logging
import time
from dataclasses import dataclass
from datetime import date, datetime
from decimal import Decimal
from typing import Any

from sqlalchemy import create_engine, text
from sqlalchemy.engine import Engine
from sqlalchemy.exc import SQLAlchemyError

from app.core.config import get_settings

logger = logging.getLogger(__name__)

# A question that cannot be answered in this long is not a question the owner
# wants to wait for, and a long query is how a read-only role still hurts a
# database. PRD section 7.3 asks for a short statement_timeout.
STATEMENT_TIMEOUT_MS = 5_000

# Hard ceiling on rows pulled into memory, independent of the LIMIT the
# validator forces. The two agree today; this one is the backstop.
MAX_ROWS = 200

_engine: Engine | None = None


class AiDatabaseUnavailable(Exception):
    """The read-only role is not configured or cannot connect."""


class SqlExecutionError(Exception):
    """The query failed. The message is passed back for the repair attempt."""


@dataclass(frozen=True)
class QueryResult:
    """Rows from a successful read, plus how long it took."""

    columns: tuple[str, ...]
    rows: tuple[dict[str, Any], ...]
    row_count: int
    elapsed_ms: int
    truncated: bool


def get_readonly_engine() -> Engine:
    """Return the shared engine for the read-only role.

    Built lazily so the application still starts when the assistant is not
    configured, which is the state every phase before this one was in.
    """
    global _engine
    if _engine is not None:
        return _engine

    url = get_settings().ai_database_url
    if not url:
        raise AiDatabaseUnavailable(
            "AI_DATABASE_URL belum diatur, sehingga asisten tidak dapat membaca database."
        )

    _engine = create_engine(
        url,
        pool_pre_ping=True,
        pool_size=2,
        max_overflow=2,
        future=True,
        # Belt and braces: ask the server for a read-only session as well. The
        # role already cannot write, so this only makes the intent explicit.
        connect_args={
            "options": (
                f"-c statement_timeout={STATEMENT_TIMEOUT_MS} "
                "-c default_transaction_read_only=on"
            )
        },
    )
    return _engine


def _to_jsonable(value: Any) -> Any:
    """Convert database types the JSON encoder does not handle.

    Decimal becomes float only when it has a fractional part; money in this
    system is whole Rupiah, and turning that into 12500.0 reads badly.
    """
    if isinstance(value, Decimal):
        return int(value) if value == value.to_integral_value() else float(value)
    if isinstance(value, datetime):
        return value.isoformat()
    if isinstance(value, date):
        return value.isoformat()
    return value


def run_readonly_query(sql: str) -> QueryResult:
    """Execute already-validated SQL and return the rows.

    The SQL must be the string the validator returned, never the model output.
    Nothing here re-checks it: this layer trusts the validator and relies on the
    database role to catch anything the validator missed.
    """
    engine = get_readonly_engine()
    started = time.perf_counter()

    try:
        with engine.connect() as connection:
            # Per-transaction, so it holds even if the connect-time option was
            # dropped by a pooler between the client and the server.
            connection.execute(text(f"SET LOCAL statement_timeout = {STATEMENT_TIMEOUT_MS}"))
            cursor = connection.execute(text(sql))
            columns = tuple(cursor.keys())
            fetched = cursor.fetchmany(MAX_ROWS + 1)
    except SQLAlchemyError as caught:
        elapsed = int((time.perf_counter() - started) * 1000)
        # The original message is what lets the repair step fix a wrong column
        # name, so it is kept rather than flattened to something generic.
        message = str(getattr(caught, "orig", caught)).strip()
        logger.info("AI query failed after %dms: %s", elapsed, message)
        raise SqlExecutionError(message) from caught

    truncated = len(fetched) > MAX_ROWS
    rows = tuple(
        {column: _to_jsonable(value) for column, value in zip(columns, row, strict=False)}
        for row in fetched[:MAX_ROWS]
    )
    elapsed = int((time.perf_counter() - started) * 1000)

    return QueryResult(
        columns=columns,
        rows=rows,
        row_count=len(rows),
        elapsed_ms=elapsed,
        truncated=truncated,
    )


def readonly_role_is_ready() -> tuple[bool, str]:
    """Check the read-only role can connect and read one allowed view.

    Used by the health and evaluation paths so a misconfigured role is reported
    plainly instead of surfacing later as a failed question.
    """
    try:
        result = run_readonly_query("SELECT 1 AS ok FROM v_stock_current LIMIT 1")
    except AiDatabaseUnavailable as caught:
        return False, str(caught)
    except SqlExecutionError as caught:
        return False, f"Role read-only tidak dapat membaca view: {caught}"
    return True, f"Role read-only siap ({result.elapsed_ms} ms)."

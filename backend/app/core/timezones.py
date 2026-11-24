"""Business-timezone helpers.

Timestamps are stored as UTC, which is correct. But every daily figure the owner
reads -- today revenue, the 7 and 30 day charts, a report for a date range --
has to be grouped by the shop calendar day in Asia/Jakarta, not by the UTC day.
The two differ by 7 hours, so without this an evening sale would land on the
following day and "omzet hari ini" would be wrong every evening.
"""

from datetime import date, datetime
from zoneinfo import ZoneInfo

from sqlalchemy import Date, cast, func
from sqlalchemy.sql.elements import ColumnElement

from app.core.config import get_settings


def business_tz() -> ZoneInfo:
    """The configured business timezone."""
    return ZoneInfo(get_settings().business_timezone)


def today_local() -> date:
    """Today, as the shop sees it."""
    return datetime.now(business_tz()).date()


def local_date(column: ColumnElement) -> ColumnElement:
    """Render a stored UTC timestamp as its calendar date in the business timezone.

    Postgres `timezone(zone, timestamptz)` converts to local wall-clock time, and
    casting that to date gives the local calendar day for grouping.
    """
    return cast(func.timezone(get_settings().business_timezone, column), Date)

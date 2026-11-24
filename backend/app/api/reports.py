"""Report and dashboard endpoints (FR-17, FR-19). Owner only (PRD section 3)."""

from datetime import date, timedelta

from fastapi import APIRouter, Query

from app.core.deps import DbSession, OwnerUser
from app.core.timezones import today_local
from app.schemas.reports import DashboardOut, SalesReportOut
from app.services import reports as reports_service

router = APIRouter(tags=["reports"])

DEFAULT_REPORT_DAYS = 30


@router.get("/reports/sales", response_model=SalesReportOut)
def sales_report(
    db: DbSession,
    _: OwnerUser,
    date_from: date | None = Query(default=None),
    date_to: date | None = Query(default=None),
) -> SalesReportOut:
    """Sales per period, per product and per category (FR-17). Owner only.

    With no dates given, the report covers the last 30 days including today.
    """
    resolved_to = date_to or today_local()
    resolved_from = date_from or resolved_to - timedelta(days=DEFAULT_REPORT_DAYS - 1)
    return reports_service.sales_report(db, resolved_from, resolved_to)


@router.get("/dashboard", response_model=DashboardOut)
def dashboard(db: DbSession, _: OwnerUser) -> DashboardOut:
    """Today revenue, transaction count, best sellers, low stock and the charts (FR-19)."""
    return reports_service.dashboard(db)

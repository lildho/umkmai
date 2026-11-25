"""Report and dashboard endpoints (FR-17, FR-19). Owner only (PRD section 3)."""

from datetime import date, timedelta

from fastapi import APIRouter, HTTPException, Query, status
from fastapi.responses import Response

from app.core.deps import DbSession, OwnerUser
from app.core.timezones import today_local
from app.schemas.reports import DashboardOut, SalesReportOut
from app.services import reports as reports_service
from app.services.csv_export import VIEWS, csv_filename, report_to_csv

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


@router.get("/reports/sales.csv")
def sales_report_csv(
    db: DbSession,
    _: OwnerUser,
    view: str = Query(default="periode", description=f"Salah satu dari: {", ".join(VIEWS)}"),
    date_from: date | None = Query(default=None),
    date_to: date | None = Query(default=None),
) -> Response:
    """Export the sales report as CSV (FR-18, priority S). Owner only.

    The same data as /reports/sales, rendered for a spreadsheet. The view
    parameter picks which breakdown to export, so the file matches whichever
    tab the owner is looking at.
    """
    resolved_to = date_to or today_local()
    resolved_from = date_from or resolved_to - timedelta(days=DEFAULT_REPORT_DAYS - 1)
    report = reports_service.sales_report(db, resolved_from, resolved_to)

    try:
        body = report_to_csv(report, view)
    except ValueError as caught:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(caught)
        ) from caught

    filename = csv_filename(view, resolved_from, resolved_to)
    return Response(
        content=body,
        media_type="text/csv; charset=utf-8",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
            # The browser fetches this with JavaScript, which cannot read the
            # filename from the header unless it is exposed to the page.
            "Access-Control-Expose-Headers": "Content-Disposition",
        },
    )


@router.get("/dashboard", response_model=DashboardOut)
def dashboard(db: DbSession, _: OwnerUser) -> DashboardOut:
    """Today revenue, transaction count, best sellers, low stock and the charts (FR-19)."""
    return reports_service.dashboard(db)

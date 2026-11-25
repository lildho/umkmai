"""CSV export tests (FR-18, priority S).

The export is only useful if the file opens correctly in the spreadsheet the
owner actually uses and the numbers in it are summable. Both are pinned here,
along with the access rule: reports are owner-only (PRD section 3).
"""

import csv
import io

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.timezones import today_local
from app.schemas.sales import SaleCreate, SaleItemIn
from app.services.csv_export import BOM, DELIMITER, VIEWS, csv_filename, report_to_csv
from app.services.reports import sales_report
from app.services.sales import create_sale
from tests.conftest import make_product


def seeded_report(db: Session, cashier, category):
    """One sale of two products, so every breakdown has rows."""
    first = make_product(
        db, sku="CSV-1", name="Kopi Ekspor", price=20000, cost=8000, stock=50,
        category_id=category.id,
    )
    second = make_product(
        db, sku="CSV-2", name="Teh Ekspor", price=10000, cost=3000, stock=50,
        category_id=category.id,
    )
    db.commit()
    create_sale(
        db,
        SaleCreate(
            items=[
                SaleItemIn(product_id=first.id, qty=3),
                SaleItemIn(product_id=second.id, qty=2),
            ],
            payment_method="cash",
        ),
        cashier,
    )
    db.commit()
    today = today_local()
    return sales_report(db, today, today)


def parse(text: str) -> list[list[str]]:
    """Read the rendered CSV back the way a spreadsheet would."""
    return list(csv.reader(io.StringIO(text.lstrip(BOM)), delimiter=DELIMITER))


def test_file_starts_with_a_utf8_bom(db: Session, cashier, category) -> None:
    """Without the BOM, Excel reads the file as a legacy codepage."""
    assert report_to_csv(seeded_report(db, cashier, category), "periode").startswith(BOM)


def test_delimiter_is_a_semicolon(db: Session, cashier, category) -> None:
    """Excel on an Indonesian locale splits on semicolons, not commas.

    A comma-delimited file would land there as one column per row, which makes
    the export useless to the person it is for.
    """
    text = report_to_csv(seeded_report(db, cashier, category), "produk")
    assert DELIMITER in text
    rows = parse(text)
    header = next(row for row in rows if row and row[0] == "Produk")
    assert len(header) == 5


@pytest.mark.parametrize("view", VIEWS)
def test_every_view_renders(db: Session, cashier, category, view: str) -> None:
    """All three breakdowns export, and each names its own kind in the header."""
    rows = parse(report_to_csv(seeded_report(db, cashier, category), view))
    assert rows[0] == ["Laporan Penjualan UMKM Kuliner"]
    assert rows[1] == ["Rincian", view]


def test_unknown_view_is_refused(db: Session, cashier, category) -> None:
    """An unrecognised view is an error, not a silently different export."""
    with pytest.raises(ValueError, match="tidak dikenal"):
        report_to_csv(seeded_report(db, cashier, category), "sesuatu")


def test_money_is_a_plain_number(db: Session, cashier, category) -> None:
    """Figures must be summable in the spreadsheet, so no Rp and no separators.

    Writing "Rp 60.000" would make every figure text and break every formula
    the owner tries to write over the file.
    """
    rows = parse(report_to_csv(seeded_report(db, cashier, category), "produk"))
    start = next(index for index, row in enumerate(rows) if row and row[0] == "Produk")
    data = [row for row in rows[start + 1 :] if row]

    kopi = next(row for row in data if row[0] == "Kopi Ekspor")
    assert kopi[1] == "3"
    assert kopi[2] == "60000", "omzet must be a bare integer"
    assert kopi[3] == "24000"
    assert kopi[4] == "36000"
    for value in kopi[1:]:
        assert int(value) == float(value)


def test_header_block_carries_the_totals(db: Session, cashier, category) -> None:
    """The file says what it covers without needing the app open."""
    report = seeded_report(db, cashier, category)
    rows = parse(report_to_csv(report, "periode"))
    flat = {row[0]: row[1] for row in rows if len(row) >= 2}
    assert flat["Total omzet (Rp)"] == str(report.total_revenue)
    assert flat["Jumlah transaksi"] == str(report.total_transactions)
    assert flat["Laba kotor (Rp)"] == str(report.total_gross_profit)
    assert "dibatalkan tidak dihitung" in flat["Catatan"]


def test_rows_match_the_report_exactly(db: Session, cashier, category) -> None:
    """The export is the report, not a second calculation of it."""
    report = seeded_report(db, cashier, category)
    rows = parse(report_to_csv(report, "kategori"))
    start = next(index for index, row in enumerate(rows) if row and row[0] == "Kategori")
    data = [row for row in rows[start + 1 :] if row]
    assert len(data) == len(report.by_category)
    for exported, source in zip(data, report.by_category, strict=True):
        assert exported[0] == source.category_name
        assert exported[1] == str(source.qty_sold)
        assert exported[2] == str(source.revenue)


def test_delimiter_inside_a_product_name_is_escaped(db: Session, cashier, category) -> None:
    """A name containing the delimiter must not split into two columns."""
    product = make_product(
        db, sku="CSV-3", name="Nasi; Ayam \"Spesial\"", price=15000, cost=5000, stock=10,
        category_id=category.id,
    )
    db.commit()
    create_sale(
        db,
        SaleCreate(items=[SaleItemIn(product_id=product.id, qty=1)], payment_method="cash"),
        cashier,
    )
    db.commit()

    today = today_local()
    rows = parse(report_to_csv(sales_report(db, today, today), "produk"))
    start = next(index for index, row in enumerate(rows) if row and row[0] == "Produk")
    names = [row[0] for row in rows[start + 1 :] if row]
    assert 'Nasi; Ayam "Spesial"' in names


def test_filename_states_the_view_and_period() -> None:
    """The downloaded file is identifiable in a folder of downloads."""
    from datetime import date

    name = csv_filename("produk", date(2026, 11, 1), date(2026, 11, 25))
    assert name == "laporan-penjualan-produk-2026-11-01-sampai-2026-11-25.csv"


# --- Through the API ---------------------------------------------------------


def test_endpoint_returns_a_csv_attachment(owner_client: TestClient, db: Session) -> None:
    """The response is a download, not something the browser renders."""
    response = owner_client.get("/api/reports/sales.csv", params={"view": "periode"})
    assert response.status_code == 200
    assert response.headers["content-type"].startswith("text/csv")
    assert "attachment" in response.headers["content-disposition"]
    assert "laporan-penjualan-periode" in response.headers["content-disposition"]
    assert response.text.startswith(BOM)


def test_endpoint_exposes_the_filename_header(owner_client: TestClient) -> None:
    """Page scripts cannot read Content-Disposition unless it is exposed."""
    response = owner_client.get("/api/reports/sales.csv")
    assert "Content-Disposition" in response.headers.get("access-control-expose-headers", "")


def test_endpoint_rejects_an_unknown_view(owner_client: TestClient) -> None:
    """A bad view parameter answers 422 rather than exporting the default."""
    response = owner_client.get("/api/reports/sales.csv", params={"view": "sesuatu"})
    assert response.status_code == 422


def test_cashier_cannot_export(cashier_client: TestClient) -> None:
    """Reports are owner-only (PRD section 3), and so is the export of them."""
    assert cashier_client.get("/api/reports/sales.csv").status_code == 403


def test_anonymous_cannot_export(client: TestClient) -> None:
    """Without a session the export answers 401."""
    assert client.get("/api/reports/sales.csv").status_code == 401

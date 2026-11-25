"""Render a sales report as CSV (FR-18, priority S).

Two choices here are about the people who actually open the file, not about
what is tidiest on paper.

Delimiter is a semicolon. The owner opens this in Excel with an Indonesian
locale, where the list separator is `;`. A comma-delimited file lands there as
a single column per row, which makes the export useless to the person it is
for. Google Sheets reads semicolons fine, so nothing is lost.

A UTF-8 byte order mark is written first. Without it Excel reads the file as
the legacy codepage and mangles any non-ASCII product name.

Money is written as a plain integer with no thousand separator and no currency
prefix, so the spreadsheet treats it as a number the owner can sum. Formatting
it as "Rp 1.250.000" would make every figure text.
"""

from __future__ import annotations

import csv
import io
from datetime import date

from app.schemas.reports import SalesReportOut

DELIMITER = ";"
BOM = "﻿"

# The three breakdowns FR-17 produces. The export follows whichever one the
# owner is looking at, so the file matches the screen.
VIEWS = ("periode", "produk", "kategori")


def _writer(buffer: io.StringIO) -> csv.writer:
    # QUOTE_MINIMAL with the standard dialect: a product name containing the
    # delimiter or a quote is escaped rather than breaking the row.
    return csv.writer(buffer, delimiter=DELIMITER, quoting=csv.QUOTE_MINIMAL, lineterminator="\r\n")


def report_to_csv(report: SalesReportOut, view: str) -> str:
    """Render one breakdown of a sales report as CSV text.

    Raises ValueError for an unknown view rather than silently exporting
    something the owner did not ask for.
    """
    if view not in VIEWS:
        raise ValueError(f"Jenis laporan tidak dikenal: {view}. Pilihan: {', '.join(VIEWS)}.")

    buffer = io.StringIO()
    writer = _writer(buffer)

    # A short header block, so a file opened weeks later still says what it is
    # and which period it covers.
    writer.writerow(["Laporan Penjualan UMKM Kuliner"])
    writer.writerow(["Rincian", view])
    writer.writerow(["Periode", f"{report.date_from} sampai {report.date_to}"])
    writer.writerow(["Total omzet (Rp)", report.total_revenue])
    writer.writerow(["Jumlah transaksi", report.total_transactions])
    writer.writerow(["Laba kotor (Rp)", report.total_gross_profit])
    writer.writerow(["Catatan", "Transaksi yang dibatalkan tidak dihitung."])
    writer.writerow([])

    if view == "periode":
        writer.writerow(["Tanggal", "Jumlah transaksi", "Omzet (Rp)"])
        for row in report.by_period:
            writer.writerow([row.day.isoformat(), row.transactions, row.revenue])

    elif view == "produk":
        writer.writerow(
            ["Produk", "Jumlah terjual", "Omzet (Rp)", "Harga pokok (Rp)", "Laba kotor (Rp)"]
        )
        for row in report.by_product:
            writer.writerow(
                [row.product_name, row.qty_sold, row.revenue, row.cost, row.gross_profit]
            )

    else:
        writer.writerow(["Kategori", "Jumlah terjual", "Omzet (Rp)"])
        for row in report.by_category:
            writer.writerow([row.category_name, row.qty_sold, row.revenue])

    return BOM + buffer.getvalue()


def csv_filename(view: str, date_from: date, date_to: date) -> str:
    """A filename that says what the file holds without needing to open it."""
    return f"laporan-penjualan-{view}-{date_from}-sampai-{date_to}.csv"

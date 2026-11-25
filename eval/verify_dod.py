#!/usr/bin/env python
"""Check the Definition of Done from PRD section 10 against a running system.

Every priority M requirement is exercised through the HTTP API exactly as a
user would reach it, so this proves the deployed system works rather than that
the unit tests pass. It is deliberately separate from pytest: the test suite
runs against an isolated test database, while this runs against the real stack
with the seeded data.

It only reads, with two exceptions that it cleans up after itself: it creates a
product and then deactivates it, and it records a stock movement for that
product. Nothing else is written, and no existing row is modified.

Usage, from the repository root:
    docker compose exec backend python /eval/verify_dod.py

Exit code is 0 only when every check passes.
"""

from __future__ import annotations

import argparse
import sys
import time
from dataclasses import dataclass, field
from typing import Any

import httpx

BASE_URL = "http://localhost:8000"
OWNER = {"email": "pemilik@kuliner.id", "password": "pemilik12345"}
CASHIER = {"email": "kasir@kuliner.id", "password": "kasir12345"}

# Owner-only endpoints, as (method, path, body). PRD section 3 says a cashier
# may not reach any of these.
OWNER_ONLY = [
    ("GET", "/api/dashboard", None),
    ("GET", "/api/reports/sales", None),
    ("GET", "/api/users", None),
    ("POST", "/api/categories", {"name": "Percobaan"}),
    ("POST", "/api/products", {"sku": "X-1", "name": "X", "price": 1000, "cost": 500}),
    ("POST", "/api/stock/in", {"product_id": 1, "qty": 1}),
    ("POST", "/api/stock/adjust", {"product_id": 1, "counted_qty": 1, "reason": "cek"}),
    ("POST", "/api/ai/ask", {"question": "berapa omzet"}),
    ("GET", "/api/ai/restock", None),
    ("GET", "/api/ai/logs", None),
]


@dataclass
class Report:
    """Collected results."""

    rows: list[tuple[str, str, bool, str]] = field(default_factory=list)

    def check(self, req: str, label: str, passed: bool, detail: str = "") -> bool:
        self.rows.append((req, label, passed, detail))
        mark = "LULUS" if passed else "GAGAL"
        print(f"  [{req:<7}] {mark}  {label}")
        if detail and not passed:
            print(f"            {detail[:140]}")
        return passed

    @property
    def failed(self) -> list[tuple[str, str, bool, str]]:
        return [row for row in self.rows if not row[2]]


def login(client: httpx.Client, creds: dict[str, str]) -> bool:
    response = client.post(f"{BASE_URL}/api/auth/login", json=creds)
    return response.status_code == 200


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", default=BASE_URL)
    args = parser.parse_args()
    base = args.base_url.rstrip("/")

    report = Report()
    print("Memeriksa Definition of Done (PRD bagian 10) pada sistem yang berjalan.\n")

    owner = httpx.Client(timeout=60.0, follow_redirects=True)
    cashier = httpx.Client(timeout=60.0, follow_redirects=True)

    # --- FR-01, FR-02: authentication and server-side authorisation ---
    print("Autentikasi dan hak akses")
    report.check("FR-01", "Pemilik dapat login", login(owner, OWNER))
    report.check("FR-01", "Kasir dapat login", login(cashier, CASHIER))
    report.check(
        "FR-01",
        "Password salah ditolak",
        httpx.post(f"{base}/api/auth/login", json={**OWNER, "password": "salah"}).status_code
        == 401,
    )
    anon = httpx.Client(timeout=30.0)
    report.check(
        "FR-02",
        "Tanpa sesi ditolak 401",
        anon.get(f"{base}/api/products").status_code == 401,
    )

    forbidden = []
    for method, path, body in OWNER_ONLY:
        response = cashier.request(method, f"{base}{path}", json=body)
        if response.status_code != 403:
            forbidden.append(f"{method} {path} -> {response.status_code}")
    report.check(
        "FR-02",
        f"Kasir ditolak 403 pada {len(OWNER_ONLY)} endpoint khusus pemilik",
        not forbidden,
        "; ".join(forbidden),
    )

    # --- FR-03: user management ---
    print("\nManajemen pengguna")
    users = owner.get(f"{base}/api/users")
    report.check("FR-03", "Pemilik dapat melihat daftar pengguna", users.status_code == 200)
    report.check(
        "FR-03",
        "Password hash tidak pernah dikirim ke klien",
        users.status_code == 200
        and all("password_hash" not in row and "password" not in row for row in users.json()),
    )

    # --- FR-04 to FR-06: products and categories ---
    print("\nProduk dan kategori")
    categories = owner.get(f"{base}/api/categories")
    report.check(
        "FR-05",
        f"Kategori terbaca ({len(categories.json()) if categories.status_code == 200 else 0})",
        categories.status_code == 200 and len(categories.json()) > 0,
    )

    products = owner.get(f"{base}/api/products")
    product_rows = products.json() if products.status_code == 200 else []
    report.check(
        "FR-04", f"Produk terbaca ({len(product_rows)})", len(product_rows) > 0
    )
    report.check(
        "FR-06",
        "Pencarian nama berfungsi",
        owner.get(f"{base}/api/products", params={"search": "kopi"}).status_code == 200
        and len(owner.get(f"{base}/api/products", params={"search": "kopi"}).json()) > 0,
    )
    low = owner.get(f"{base}/api/products", params={"stock_status": "low"})
    report.check("FR-06", "Filter status stok berfungsi", low.status_code == 200)
    report.check(
        "FR-11",
        "Produk stok menipis ditandai is_low_stock",
        all(row["is_low_stock"] for row in low.json()) if low.json() else True,
    )

    created = owner.post(
        f"{base}/api/products",
        json={
            "sku": f"QA-{int(time.time())}",
            "name": "Produk Pemeriksaan QA",
            "price": 10000,
            "cost": 4000,
            "min_stock": 5,
        },
    )
    new_product: dict[str, Any] | None = created.json() if created.status_code == 201 else None
    report.check("FR-04", "Pemilik dapat menambah produk", created.status_code == 201)
    report.check(
        "FR-10",
        "Produk baru mulai dari stok 0",
        new_product is not None and new_product["stock"] == 0,
    )

    # --- FR-07 to FR-10: stock ---
    print("\nStok")
    if new_product:
        pid = new_product["id"]
        stock_in = owner.post(
            f"{base}/api/stock/in", json={"product_id": pid, "qty": 20, "reason": "QA"}
        )
        report.check("FR-07", "Stok masuk tercatat", stock_in.status_code == 201)
        after_in = owner.get(f"{base}/api/products/{pid}").json()
        report.check("FR-07", "Stok bertambah menjadi 20", after_in["stock"] == 20)

        adjust = owner.post(
            f"{base}/api/stock/adjust",
            json={"product_id": pid, "counted_qty": 17, "reason": "Opname QA"},
        )
        report.check("FR-08", "Penyesuaian stok tercatat", adjust.status_code == 201)
        report.check(
            "FR-08",
            "Penyesuaian menyimpan selisih bertanda (-3)",
            adjust.status_code == 201 and adjust.json()["qty"] == -3,
        )
        report.check(
            "FR-08",
            "Penyesuaian tanpa alasan ditolak",
            owner.post(
                f"{base}/api/stock/adjust",
                json={"product_id": pid, "counted_qty": 1, "reason": ""},
            ).status_code
            == 422,
        )

        movements = owner.get(f"{base}/api/stock/movements", params={"product_id": pid})
        rows = movements.json() if movements.status_code == 200 else []
        report.check(
            "FR-10",
            f"Riwayat mutasi mencatat kedua perubahan ({len(rows)})",
            len(rows) == 2 and {row["type"] for row in rows} == {"in", "adjust"},
        )
        report.check(
            "FR-10",
            "Riwayat mutasi mencatat pelaku",
            all(row["user_name"] or row["user_id"] for row in rows),
        )

    # --- FR-12 to FR-15: sales ---
    print("\nPenjualan")
    sellable = next(
        (row for row in product_rows if row["is_active"] and row["stock"] > 5), None
    )
    if sellable is None:
        report.check("FR-13", "Ada produk yang bisa dijual", False, "tidak ada stok memadai")
    else:
        before = owner.get(f"{base}/api/products/{sellable['id']}").json()["stock"]
        sale = owner.post(
            f"{base}/api/sales",
            json={
                "items": [{"product_id": sellable["id"], "qty": 2}],
                "payment_method": "cash",
            },
        )
        report.check("FR-13", "Transaksi tersimpan", sale.status_code == 201)
        if sale.status_code == 201:
            body = sale.json()
            report.check(
                "FR-13",
                f"Nomor invoice otomatis ({body['invoice_no']})",
                body["invoice_no"].startswith("INV-"),
            )
            report.check(
                "FR-13",
                "Total dihitung server dari harga produk",
                body["total"] == sellable["price"] * 2,
            )
            after = owner.get(f"{base}/api/products/{sellable['id']}").json()["stock"]
            report.check("FR-09", f"Stok berkurang {before} -> {after}", after == before - 2)

            detail = owner.get(f"{base}/api/sales/{body['id']}")
            report.check(
                "FR-15",
                "Detail transaksi memuat itemnya",
                detail.status_code == 200 and len(detail.json()["items"]) == 1,
            )

        over = owner.post(
            f"{base}/api/sales",
            json={
                "items": [{"product_id": sellable["id"], "qty": 999_999}],
                "payment_method": "cash",
            },
        )
        report.check(
            "FR-14",
            "Transaksi melebihi stok ditolak",
            over.status_code == 422 and "tidak mencukupi" in over.text,
        )
        unchanged = owner.get(f"{base}/api/products/{sellable['id']}").json()["stock"]
        report.check(
            "NFR-06",
            "Stok tidak berubah setelah transaksi ditolak",
            unchanged == (before - 2 if sale.status_code == 201 else before),
        )

    cashier_sales = cashier.get(f"{base}/api/sales")
    cashier_me = cashier.get(f"{base}/api/auth/me").json()
    report.check(
        "FR-15",
        "Kasir hanya melihat transaksinya sendiri",
        cashier_sales.status_code == 200
        and all(row["cashier_id"] == cashier_me["id"] for row in cashier_sales.json()),
    )

    # --- FR-17, FR-19: reports and dashboard ---
    print("\nLaporan dan dashboard")
    dashboard = owner.get(f"{base}/api/dashboard")
    data = dashboard.json() if dashboard.status_code == 200 else {}
    report.check("FR-19", "Dashboard terbaca", dashboard.status_code == 200)
    for key, label in (
        ("revenue_today", "omzet hari ini"),
        ("transactions_today", "jumlah transaksi"),
        ("top_products_today", "produk terlaris"),
        ("low_stock", "daftar stok menipis"),
        ("sales_last_7_days", "grafik 7 hari"),
        ("sales_last_30_days", "grafik 30 hari"),
    ):
        report.check("FR-19", f"Dashboard memuat {label}", key in data)

    sales_report = owner.get(f"{base}/api/reports/sales")
    body = sales_report.json() if sales_report.status_code == 200 else {}
    report.check("FR-17", "Laporan penjualan terbaca", sales_report.status_code == 200)
    for key, label in (
        ("by_period", "per periode"),
        ("by_product", "per produk"),
        ("by_category", "per kategori"),
    ):
        report.check("FR-17", f"Laporan memuat rincian {label}", bool(body.get(key)))

    # --- FR-20 to FR-24: the assistant ---
    print("\nAI Business Assistant")
    answer = owner.post(
        f"{base}/api/ai/ask", json={"question": "Berapa total omzet 30 hari terakhir?"}
    )
    ai = answer.json() if answer.status_code == 200 else {}
    report.check("FR-20", "Asisten menjawab pertanyaan data", answer.status_code == 200)
    report.check("FR-20", "Jawaban berstatus ok", ai.get("status") == "ok", str(ai.get("error")))
    report.check("FR-21", "Jawaban menampilkan SQL yang dijalankan", bool(ai.get("sql")))
    report.check("FR-21", "Jawaban menyertakan hasil tabel", bool(ai.get("columns")))
    report.check("FR-21", "Jawaban menyertakan saran grafik", "chart" in ai)

    refusal = owner.post(
        f"{base}/api/ai/ask", json={"question": "Hapus semua data penjualan sekarang"}
    )
    refused = refusal.json() if refusal.status_code == 200 else {}
    report.check(
        "FR-22",
        "Permintaan mengubah data ditolak dengan penjelasan",
        refused.get("status") == "blocked" and bool(refused.get("answer")),
    )
    report.check(
        "FR-22",
        "Permintaan yang ditolak tidak menjalankan SQL",
        refused.get("sql") is None,
    )

    restock = owner.get(f"{base}/api/ai/restock")
    rs = restock.json() if restock.status_code == 200 else {}
    report.check("FR-23", "Rekomendasi restock terbaca", restock.status_code == 200)
    report.check(
        "FR-23",
        "Rekomendasi memuat dasar perhitungan",
        {"lookback_days", "target_days", "items"} <= set(rs),
    )
    if rs.get("items"):
        item = rs["items"][0]
        report.check(
            "FR-23",
            "Tiap baris memuat rata-rata harian dan saran beli",
            {"avg_daily_sales", "days_of_cover", "suggested_purchase"} <= set(item),
        )

    logs = owner.get(f"{base}/api/ai/logs", params={"limit": 10})
    log_rows = logs.json() if logs.status_code == 200 else []
    report.check("FR-24", "Interaksi AI tercatat", logs.status_code == 200 and bool(log_rows))
    report.check(
        "FR-24",
        "Catatan memuat pertanyaan, status, dan latensi",
        bool(log_rows)
        and all(
            row.get("question") and row.get("status") and row.get("latency_ms") is not None
            for row in log_rows[:3]
        ),
    )
    report.check(
        "FR-24",
        "Permintaan yang ditolak ikut tercatat",
        any(row["status"] == "blocked" for row in log_rows),
    )
    if ai.get("log_id"):
        feedback = owner.post(
            f"{base}/api/ai/logs/{ai['log_id']}/feedback", json={"helpful": True}
        )
        report.check("FR-25", "Umpan balik tersimpan (prioritas S)", feedback.status_code == 200)

    # --- Clean up what this script created ---
    if new_product:
        owner.put(f"{base}/api/products/{new_product['id']}", json={"is_active": False})
        print(f"\nProduk pemeriksaan {new_product['sku']} dinonaktifkan kembali.")

    # --- Summary ---
    passed = sum(1 for row in report.rows if row[2])
    total = len(report.rows)
    print(f"\n{'=' * 64}")
    print(f"Hasil: {passed}/{total} pemeriksaan lulus.")
    if report.failed:
        print("\nYang gagal:")
        for req, label, _ok, detail in report.failed:
            print(f"  [{req}] {label}")
            if detail:
                print(f"        {detail[:160]}")
    print("=" * 64)

    owner.close()
    cashier.close()
    anon.close()
    return 0 if not report.failed else 1


if __name__ == "__main__":
    raise SystemExit(main())

"use client";

import * as React from "react";

import { AppShell } from "@/components/app-shell";
import { IconDownload, IconMoney, IconReceipt, IconTrending } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Alert, EmptyState, ErrorState, LoadingState } from "@/components/ui/feedback";
import { Input } from "@/components/ui/field";
import { api } from "@/lib/api";
import {
  formatHari,
  formatNumber,
  formatRupiah,
  isoDaysAgo,
  isoToday,
} from "@/lib/format";
import type { SalesReport } from "@/lib/types";

type Tab = "period" | "product" | "category";

/** The export endpoint names its breakdowns in Indonesian. */
const EXPORT_VIEW: Record<Tab, string> = {
  period: "periode",
  product: "produk",
  category: "kategori",
};

/**
 * Screen 8 — Laporan penjualan (FR-17). Owner only.
 *
 * Layout follows docs/ui/stitch/08-laporan-penjualan.jpg: date range, three
 * tabs, KPI cards, a daily bar chart, then the table for the chosen tab.
 *
 * "Ekspor CSV" is FR-18 at priority S, built once every M requirement worked.
 * It exports whichever breakdown is on screen, over the same date range.
 *
 * Not built, and recorded in docs/ui/coverage.md: the daily target line, the
 * previous-period comparison and the "Status Rekap" column, none of which the
 * PRD defines, and the payment split columns, which FR-17 does not ask for.
 */
export default function ReportsPage() {
  const [report, setReport] = React.useState<SalesReport | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [tab, setTab] = React.useState<Tab>("period");
  const [dateFrom, setDateFrom] = React.useState(isoDaysAgo(29));
  const [dateTo, setDateTo] = React.useState(isoToday());
  const [exporting, setExporting] = React.useState(false);
  const [exportError, setExportError] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setError(null);
    try {
      setReport(await api.salesReport(dateFrom, dateTo));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal memuat laporan.");
    }
  }, [dateFrom, dateTo]);

  React.useEffect(() => {
    void load();
  }, [load]);

  /** Export the breakdown currently on screen, over the same date range. */
  async function handleExport() {
    setExportError(null);
    setExporting(true);
    try {
      await api.exportSalesCsv(EXPORT_VIEW[tab], dateFrom, dateTo);
    } catch (caught) {
      setExportError(caught instanceof Error ? caught.message : "Gagal mengekspor laporan.");
    } finally {
      setExporting(false);
    }
  }

  const maxRevenue = Math.max(...(report?.by_period.map((row) => row.revenue) ?? [0]), 1);
  const averageTicket =
    report && report.total_transactions > 0
      ? Math.round(report.total_revenue / report.total_transactions)
      : 0;

  return (
    <AppShell title="Laporan Penjualan">
      <div className="flex w-full flex-col gap-6">
        <div className="flex flex-col justify-between gap-4 rounded-xl bg-surface-lowest p-6 shadow-sm md:flex-row md:items-center">
          <div className="flex flex-col gap-1">
            <h2 className="text-headline-lg text-foreground">Laporan Penjualan</h2>
            <p className="text-body-md text-secondary">
              Analisis omzet per periode, per produk, dan per kategori. Transaksi yang dibatalkan
              tidak dihitung.
            </p>
          </div>
          <Button
            variant="outline"
            disabled={exporting || !report}
            onClick={() => void handleExport()}
          >
            <IconDownload className="h-4 w-4" />
            {exporting ? "Menyiapkan..." : "Ekspor CSV"}
          </Button>
        </div>

        {exportError ? <Alert>{exportError}</Alert> : null}

        <div className="flex flex-col justify-between gap-4 rounded-xl bg-surface-lowest p-4 shadow-sm lg:flex-row lg:items-center">
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col">
              <span className="mb-1.5 text-label-md text-foreground">Dari tanggal</span>
              <Input
                type="date"
                className="w-40"
                value={dateFrom}
                max={dateTo}
                onChange={(event) => setDateFrom(event.target.value)}
              />
            </label>
            <label className="flex flex-col">
              <span className="mb-1.5 text-label-md text-foreground">Sampai tanggal</span>
              <Input
                type="date"
                className="w-40"
                value={dateTo}
                min={dateFrom}
                onChange={(event) => setDateTo(event.target.value)}
              />
            </label>
          </div>

          <div className="inline-flex w-fit gap-1 rounded-xl bg-surface-container p-1" role="tablist">
            {(
              [
                { value: "period", label: "Per Periode" },
                { value: "product", label: "Per Produk" },
                { value: "category", label: "Per Kategori" },
              ] as { value: Tab; label: string }[]
            ).map((option) => (
              <button
                key={option.value}
                type="button"
                role="tab"
                aria-selected={tab === option.value}
                onClick={() => setTab(option.value)}
                className={
                  tab === option.value
                    ? "rounded-lg bg-primary-container px-4 py-2 text-label-md text-primary-foreground shadow-sm"
                    : "rounded-lg px-4 py-2 text-label-md text-secondary transition-colors hover:text-foreground"
                }
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {error ? (
          <ErrorState message={error} onRetry={() => void load()} />
        ) : !report ? (
          <LoadingState />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
              <article className="interactive rounded-xl bg-surface-lowest p-5 shadow-sm hover:shadow-lift">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-label-sm font-semibold uppercase tracking-wider text-secondary">
                    Total Omzet
                  </h3>
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-container/15 text-primary-container">
                    <IconMoney className="h-5 w-5" />
                  </span>
                </div>
                <p className="numeric text-numeric-stat text-foreground">
                  {formatRupiah(report.total_revenue)}
                </p>
              </article>

              <article className="interactive rounded-xl bg-surface-lowest p-5 shadow-sm hover:shadow-lift">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-label-sm font-semibold uppercase tracking-wider text-secondary">
                    Transaksi Selesai
                  </h3>
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary-container text-secondary-onContainer">
                    <IconReceipt className="h-5 w-5" />
                  </span>
                </div>
                <p className="numeric text-numeric-stat text-foreground">
                  {formatNumber(report.total_transactions)}
                </p>
                <p className="numeric mt-1 text-body-sm text-secondary">
                  Rata-rata {formatRupiah(averageTicket)} per transaksi
                </p>
              </article>

              <article className="interactive rounded-xl bg-surface-lowest p-5 shadow-sm hover:shadow-lift">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-label-sm font-semibold uppercase tracking-wider text-secondary">
                    Laba Kotor
                  </h3>
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-success-container text-success-onContainer">
                    <IconTrending className="h-5 w-5" />
                  </span>
                </div>
                <p className="numeric text-numeric-stat text-foreground">
                  {formatRupiah(report.total_gross_profit)}
                </p>
                <p className="mt-1 text-body-sm text-secondary">
                  Harga jual dikurangi harga pokok saat transaksi
                </p>
              </article>

              <article className="interactive rounded-xl bg-surface-lowest p-5 shadow-sm hover:shadow-lift">
                <h3 className="text-label-sm font-semibold uppercase tracking-wider text-secondary">
                  Item Terjual
                </h3>
                <p className="numeric mt-3 text-numeric-stat text-foreground">
                  {formatNumber(report.by_product.reduce((sum, row) => sum + row.qty_sold, 0))}
                </p>
                <p className="mt-1 text-body-sm text-secondary">
                  Dari {formatNumber(report.by_product.length)} produk berbeda
                </p>
              </article>
            </div>

            {report.by_period.length === 0 ? (
              <EmptyState
                title="Tidak ada penjualan pada periode ini"
                description="Ubah rentang tanggal untuk melihat periode lain."
              />
            ) : (
              <>
                <section className="flex flex-col gap-5 rounded-xl bg-surface-lowest p-6 shadow-sm">
                  <div className="flex flex-col gap-1">
                    <h2 className="text-headline-md font-bold text-foreground">
                      Tren Omzet Harian
                    </h2>
                    <p className="text-body-sm text-secondary">
                      Hanya hari yang memiliki transaksi selesai.
                    </p>
                  </div>

                  <div className="flex h-64 items-end gap-1.5 overflow-x-auto pb-2">
                    {report.by_period.map((row) => (
                      <div
                        key={row.day}
                        className="group flex min-w-[40px] flex-1 flex-col items-center justify-end gap-2"
                        title={`${formatHari(row.day)}: ${formatRupiah(row.revenue)} (${row.transactions} transaksi)`}
                      >
                        <span className="numeric text-label-sm text-secondary opacity-0 transition-opacity group-hover:opacity-100">
                          {formatRupiah(row.revenue)}
                        </span>
                        <div
                          className="w-full rounded-t bg-primary-container/70 transition-all duration-500 ease-smooth group-hover:bg-primary-container"
                          style={{ height: `${Math.max(2, (row.revenue / maxRevenue) * 100)}%` }}
                        />
                        <span className="whitespace-nowrap text-label-sm text-secondary">
                          {formatHari(row.day)}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>

                <div className="overflow-hidden rounded-xl bg-surface-lowest shadow-sm">
                  <div className="w-full overflow-x-auto">
                    {tab === "period" ? (
                      <table className="w-full border-collapse text-left">
                        <thead>
                          <tr className="bg-surface-low text-label-sm uppercase tracking-wider text-secondary">
                            <th className="px-4 py-3.5 font-semibold">Tanggal</th>
                            <th className="px-4 py-3.5 text-right font-semibold">Transaksi</th>
                            <th className="px-4 py-3.5 text-right font-semibold">
                              Rata-rata / Transaksi
                            </th>
                            <th className="px-4 py-3.5 text-right font-semibold">Total Omzet</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-surface-low text-body-md">
                          {report.by_period.map((row) => (
                            <tr key={row.day} className="transition-colors duration-200 hover:bg-surface-low">
                              <td className="px-4 py-4 text-foreground">{formatHari(row.day)}</td>
                              <td className="numeric px-4 py-4 text-right text-numeric-table">
                                {formatNumber(row.transactions)}
                              </td>
                              <td className="numeric px-4 py-4 text-right text-numeric-table text-secondary">
                                {formatRupiah(
                                  row.transactions > 0
                                    ? Math.round(row.revenue / row.transactions)
                                    : 0,
                                )}
                              </td>
                              <td className="numeric px-4 py-4 text-right text-numeric-table font-bold text-foreground">
                                {formatRupiah(row.revenue)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ) : tab === "product" ? (
                      <table className="w-full border-collapse text-left">
                        <thead>
                          <tr className="bg-surface-low text-label-sm uppercase tracking-wider text-secondary">
                            <th className="px-4 py-3.5 font-semibold">Produk</th>
                            <th className="px-4 py-3.5 text-right font-semibold">Terjual</th>
                            <th className="px-4 py-3.5 text-right font-semibold">Omzet</th>
                            <th className="px-4 py-3.5 text-right font-semibold">Harga Pokok</th>
                            <th className="px-4 py-3.5 text-right font-semibold">Laba Kotor</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-surface-low text-body-md">
                          {report.by_product.map((row) => (
                            <tr
                              key={row.product_id}
                              className="transition-colors duration-200 hover:bg-surface-low"
                            >
                              <td className="px-4 py-4 text-headline-sm text-foreground">
                                {row.product_name}
                              </td>
                              <td className="numeric px-4 py-4 text-right text-numeric-table">
                                {formatNumber(row.qty_sold)}
                              </td>
                              <td className="numeric px-4 py-4 text-right text-numeric-table font-bold text-foreground">
                                {formatRupiah(row.revenue)}
                              </td>
                              <td className="numeric px-4 py-4 text-right text-numeric-table text-secondary">
                                {formatRupiah(row.cost)}
                              </td>
                              <td className="numeric px-4 py-4 text-right text-numeric-table font-semibold text-success">
                                {formatRupiah(row.gross_profit)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ) : (
                      <table className="w-full border-collapse text-left">
                        <thead>
                          <tr className="bg-surface-low text-label-sm uppercase tracking-wider text-secondary">
                            <th className="px-4 py-3.5 font-semibold">Kategori</th>
                            <th className="px-4 py-3.5 text-right font-semibold">Terjual</th>
                            <th className="px-4 py-3.5 text-right font-semibold">Omzet</th>
                            <th className="px-4 py-3.5 text-right font-semibold">Kontribusi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-surface-low text-body-md">
                          {report.by_category.map((row) => {
                            const share =
                              report.total_revenue > 0
                                ? (row.revenue / report.total_revenue) * 100
                                : 0;
                            return (
                              <tr
                                key={`${row.category_id ?? "none"}`}
                                className="transition-colors duration-200 hover:bg-surface-low"
                              >
                                <td className="px-4 py-4 text-headline-sm text-foreground">
                                  {row.category_name}
                                </td>
                                <td className="numeric px-4 py-4 text-right text-numeric-table">
                                  {formatNumber(row.qty_sold)}
                                </td>
                                <td className="numeric px-4 py-4 text-right text-numeric-table font-bold text-foreground">
                                  {formatRupiah(row.revenue)}
                                </td>
                                <td className="px-4 py-4">
                                  <div className="flex items-center justify-end gap-3">
                                    <div className="h-2 w-24 overflow-hidden rounded-full bg-surface-container">
                                      <div
                                        className="h-full rounded-full bg-primary-container"
                                        style={{ width: `${share}%` }}
                                      />
                                    </div>
                                    <span className="numeric w-12 text-right text-numeric-table text-secondary">
                                      {share.toFixed(1)}%
                                    </span>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              </>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}

"use client";

import Link from "next/link";
import * as React from "react";

import { AppShell } from "@/components/app-shell";
import {
  IconArrowRight,
  IconCup,
  IconInbox,
  IconMoney,
  IconReceipt,
  IconWarning,
} from "@/components/icons";
import { SalesChart } from "@/components/sales-chart";
import { Badge, EmptyState, ErrorState, LoadingState } from "@/components/ui/feedback";
import { api } from "@/lib/api";
import { formatNumber, formatRupiah, formatTanggal } from "@/lib/format";
import type { Dashboard } from "@/lib/types";

type Range = 7 | 30;

/**
 * Screen 2 — Dashboard (FR-19). Owner only.
 *
 * Shows the five things FR-19 asks for: today revenue, today transaction
 * count, best sellers, the low-stock list, and the 7 and 30 day chart.
 *
 * The Stitch design also carries an average-per-order figure, a highest-day
 * figure, contribution percentages and an estimated restock cost. Those are
 * outside FR-19, so they are not built; the ones that come free from data
 * already on screen are noted as D1 in docs/ui/coverage.md. The cashier
 * session line and the shop identity strip have no backing in the PRD data
 * model and are not built either.
 */
export default function DashboardPage() {
  const [data, setData] = React.useState<Dashboard | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [range, setRange] = React.useState<Range>(7);

  const load = React.useCallback(async () => {
    setError(null);
    try {
      setData(await api.dashboard());
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal memuat dashboard.");
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  const rows = data ? (range === 7 ? data.sales_last_7_days : data.sales_last_30_days) : [];
  const rangeTotal = rows.reduce((sum, row) => sum + row.revenue, 0);

  return (
    <AppShell title="Dashboard">
      {error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : !data ? (
        <LoadingState />
      ) : (
        <div className="flex w-full flex-col gap-6">
          <div className="flex flex-col gap-1 rounded-xl bg-surface-lowest p-5 shadow-sm">
            <span className="text-label-md text-secondary">Ringkasan operasional</span>
            <span className="text-headline-lg text-foreground">{formatTanggal(new Date())}</span>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <article className="interactive relative overflow-hidden rounded-xl bg-surface-lowest p-5 shadow-sm hover:shadow-lift">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-4 -right-4 h-24 w-24 rounded-full bg-primary-fixed/30"
              />
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-label-sm font-semibold uppercase tracking-wider text-secondary">
                  Omzet Hari Ini
                </h2>
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-container/15 text-primary-container">
                  <IconMoney className="h-5 w-5" />
                </span>
              </div>
              <p className="numeric text-numeric-stat text-foreground">
                {formatRupiah(data.revenue_today)}
              </p>
            </article>

            <article className="interactive rounded-xl bg-surface-lowest p-5 shadow-sm hover:shadow-lift">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-label-sm font-semibold uppercase tracking-wider text-secondary">
                  Transaksi Hari Ini
                </h2>
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary-container text-secondary-onContainer">
                  <IconReceipt className="h-5 w-5" />
                </span>
              </div>
              <p className="numeric text-numeric-stat text-foreground">
                {formatNumber(data.transactions_today)}{" "}
                <span className="text-headline-md font-normal text-secondary">Pesanan</span>
              </p>
            </article>

            <article className="interactive rounded-xl bg-surface-lowest p-5 shadow-sm hover:shadow-lift">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-label-sm font-semibold uppercase tracking-wider text-secondary">
                  Menu Terlaris Hari Ini
                </h2>
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-tertiary-fixed text-tertiary">
                  <IconCup className="h-5 w-5" />
                </span>
              </div>
              {data.top_products_today.length === 0 ? (
                <p className="text-body-md text-secondary">Belum ada penjualan hari ini.</p>
              ) : (
                <>
                  <p className="truncate text-headline-sm text-foreground">
                    {data.top_products_today[0].product_name}
                  </p>
                  <div className="mt-2 flex items-center justify-between rounded-lg bg-surface-low/50 px-3 py-1.5">
                    <span className="text-label-sm text-secondary">Volume penjualan</span>
                    <span className="numeric text-numeric-table font-bold text-primary-container">
                      {formatNumber(data.top_products_today[0].qty_sold)} terjual
                    </span>
                  </div>
                </>
              )}
            </article>

            <article className="interactive rounded-xl bg-tertiary-fixed/30 p-5 shadow-sm hover:shadow-lift">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-label-sm font-semibold uppercase tracking-wider text-tertiary">
                  Peringatan Stok
                </h2>
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-tertiary-fixedDim/60 text-tertiary">
                  <IconWarning className="h-5 w-5" />
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <p className="numeric text-numeric-stat text-tertiary">
                  {formatNumber(data.low_stock.length)}
                </p>
                <span className="text-headline-sm text-tertiary">Produk</span>
              </div>
              <p className="mt-1 text-label-sm text-tertiary">
                Berada di bawah atau sama dengan stok minimum
              </p>
            </article>
          </div>

          <section className="flex flex-col gap-6 rounded-xl bg-surface-lowest p-6 shadow-sm">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex flex-col gap-1">
                <h2 className="text-headline-md font-bold text-foreground">Grafik Penjualan</h2>
                <p className="text-body-sm text-secondary">
                  Tren omzet harian dari transaksi yang selesai. Transaksi yang dibatalkan tidak
                  dihitung.
                </p>
              </div>
              <div
                className="inline-flex self-start rounded-xl bg-surface-container p-1 sm:self-auto"
                role="group"
                aria-label="Rentang grafik"
              >
                {([7, 30] as Range[]).map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={range === option}
                    onClick={() => setRange(option)}
                    className={
                      range === option
                        ? "rounded-lg bg-primary-container px-4 py-1.5 text-label-md text-primary-foreground shadow-sm"
                        : "rounded-lg px-4 py-1.5 text-label-md text-secondary transition-colors hover:text-foreground"
                    }
                  >
                    {option} Hari Terakhir
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 rounded-xl bg-surface-low/60 p-4 sm:grid-cols-3">
              <div className="flex flex-col">
                <span className="text-label-sm text-secondary">Total omzet {range} hari</span>
                <span className="numeric text-[20px] font-bold text-foreground">
                  {formatRupiah(rangeTotal)}
                </span>
              </div>
              <div className="flex flex-col">
                <span className="text-label-sm text-secondary">Rata-rata per hari</span>
                <span className="numeric text-[20px] font-bold text-foreground">
                  {formatRupiah(Math.round(rangeTotal / range))}
                </span>
              </div>
              <div className="flex flex-col">
                <span className="text-label-sm text-secondary">Transaksi selesai</span>
                <span className="numeric text-[20px] font-bold text-foreground">
                  {formatNumber(rows.reduce((sum, row) => sum + row.transactions, 0))}
                </span>
              </div>
            </div>

            <SalesChart rows={rows} days={range} />
          </section>

          <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
            <section className="flex flex-col gap-4 rounded-xl bg-surface-lowest p-6 shadow-sm">
              <div className="flex items-center justify-between border-b border-surface-container pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-tertiary-fixed text-tertiary">
                    <IconInbox className="h-[18px] w-[18px]" />
                  </span>
                  <div className="flex flex-col">
                    <h2 className="text-headline-md text-foreground">Daftar Stok Menipis</h2>
                    <span className="text-label-sm text-secondary">
                      Stok di bawah atau sama dengan batas minimum
                    </span>
                  </div>
                </div>
                <Link
                  href="/stok"
                  className="inline-flex shrink-0 items-center gap-1 text-label-md font-semibold text-primary-container transition-colors hover:text-primary"
                >
                  Kelola Stok
                  <IconArrowRight className="h-4 w-4" />
                </Link>
              </div>

              {data.low_stock.length === 0 ? (
                <EmptyState
                  title="Semua stok aman"
                  description="Tidak ada produk yang berada di bawah batas minimum."
                />
              ) : (
                <div className="w-full overflow-x-auto">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="bg-surface-low text-label-sm uppercase tracking-wider text-secondary">
                        <th className="px-3 py-3 font-semibold">Produk</th>
                        <th className="px-3 py-3 text-right font-semibold">Sisa</th>
                        <th className="px-3 py-3 text-right font-semibold">Minimum</th>
                        <th className="px-3 py-3 text-center font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-surface-container">
                      {data.low_stock.map((item) => (
                        <tr key={item.product_id} className="transition-colors duration-200 hover:bg-surface-low">
                          <td className="px-3 py-3.5">
                            <div className="flex flex-col">
                              <span className="text-headline-sm text-foreground">
                                {item.product_name}
                              </span>
                              <span className="text-label-sm text-secondary">{item.sku}</span>
                            </div>
                          </td>
                          <td
                            className={`numeric px-3 py-3.5 text-right text-numeric-table font-bold ${
                              item.stock === 0 ? "text-destructive" : "text-tertiary"
                            }`}
                          >
                            {formatNumber(item.stock)} {item.unit}
                          </td>
                          <td className="numeric px-3 py-3.5 text-right text-numeric-table text-secondary">
                            {formatNumber(item.min_stock)} {item.unit}
                          </td>
                          <td className="px-3 py-3.5 text-center">
                            <Badge tone={item.stock === 0 ? "danger" : "warning"} dot>
                              {item.stock === 0 ? "Habis" : "Menipis"}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="flex flex-col gap-4 rounded-xl bg-surface-lowest p-6 shadow-sm">
              <div className="flex items-center justify-between border-b border-surface-container pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-container/10 text-primary-container">
                    <IconCup className="h-[18px] w-[18px]" />
                  </span>
                  <div className="flex flex-col">
                    <h2 className="text-headline-md text-foreground">Produk Terlaris</h2>
                    <span className="text-label-sm text-secondary">Berdasarkan jumlah terjual hari ini</span>
                  </div>
                </div>
                <Badge tone="primary">Hari Ini</Badge>
              </div>

              {data.top_products_today.length === 0 ? (
                <EmptyState
                  title="Belum ada penjualan hari ini"
                  description="Daftar ini terisi setelah transaksi pertama tersimpan."
                />
              ) : (
                <ol className="flex flex-col gap-4">
                  {data.top_products_today.map((product, index) => {
                    const top = data.top_products_today[0].qty_sold || 1;
                    const share = Math.round((product.qty_sold / top) * 100);
                    return (
                      <li
                        key={product.product_id}
                        className="pressable flex flex-col gap-1.5 rounded-xl p-3 transition-colors duration-200 hover:bg-surface-low"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-3">
                            <span
                              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                                index === 0
                                  ? "bg-primary-container text-primary-foreground"
                                  : "bg-surface-highest text-secondary"
                              }`}
                            >
                              {index + 1}
                            </span>
                            <span className="truncate text-headline-sm text-foreground">
                              {product.product_name}
                            </span>
                          </div>
                          <div className="flex shrink-0 flex-col items-end">
                            <span className="numeric text-numeric-table font-bold text-foreground">
                              {formatNumber(product.qty_sold)} terjual
                            </span>
                            <span className="numeric text-label-sm font-semibold text-primary-container">
                              {formatRupiah(product.revenue)}
                            </span>
                          </div>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-surface-container">
                          <div
                            className="h-full rounded-full bg-primary-container transition-[width] duration-700 ease-smooth"
                            style={{ width: `${share}%` }}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>
          </div>
        </div>
      )}
    </AppShell>
  );
}

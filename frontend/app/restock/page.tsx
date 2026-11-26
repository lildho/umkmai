"use client";

import Link from "next/link";
import * as React from "react";

import { AppShell } from "@/components/app-shell";
import { IconRestock, IconSparkle, IconWarning } from "@/components/icons";
import { Badge, EmptyState, ErrorState, LoadingState, type Tone } from "@/components/ui/feedback";
import { Select } from "@/components/ui/field";
import { api } from "@/lib/api";
import { formatNumber, formatTanggal } from "@/lib/format";
import type { RestockItem, RestockReport } from "@/lib/types";

const URGENCY: Record<RestockItem["urgency"], { tone: Tone; label: string }> = {
  mendesak: { tone: "danger", label: "Mendesak" },
  perhatian: { tone: "warning", label: "Perhatian" },
  aman: { tone: "success", label: "Aman" },
};

const TARGET_OPTIONS = [3, 7, 14, 30];

/**
 * Screen 10 — Rekomendasi restock (FR-23). Owner only.
 *
 * Every number here is computed by app/ai/restock.py in plain Python. The model
 * writes only the paragraph at the top, and it is handed the finished figures
 * rather than asked to work them out. CLAUDE.md requires that split, so a
 * hallucinated number can never become a purchase quantity.
 *
 * The page states the inputs it used, so any figure can be re-derived by hand.
 */
export default function RestockPage() {
  const [report, setReport] = React.useState<RestockReport | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [targetDays, setTargetDays] = React.useState(7);

  const load = React.useCallback(async () => {
    setError(null);
    setReport(null);
    try {
      setReport(await api.restock(targetDays));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal memuat rekomendasi.");
    }
  }, [targetDays]);

  React.useEffect(() => {
    void load();
  }, [load]);

  return (
    <AppShell title="Rekomendasi Restock">
      <div className="flex w-full flex-col gap-6">
        <div className="flex flex-col justify-between gap-4 rounded-xl bg-surface-lowest p-6 shadow-sm md:flex-row md:items-center">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-container text-primary-foreground">
              <IconRestock className="h-6 w-6" />
            </span>
            <div className="flex flex-col">
              <h2 className="text-headline-lg text-foreground">Rekomendasi Belanja Stok</h2>
              <p className="mt-0.5 text-body-md text-secondary">
                Dihitung dari rata-rata penjualan harian dan sisa stok.
              </p>
            </div>
          </div>
          <label className="flex flex-col">
            <span className="mb-1.5 text-label-md text-foreground">Target ketersediaan</span>
            <Select
              className="w-48"
              value={targetDays}
              onChange={(event) => setTargetDays(Number(event.target.value))}
            >
              {TARGET_OPTIONS.map((days) => (
                <option key={days} value={days}>
                  {days} hari ke depan
                </option>
              ))}
            </Select>
          </label>
        </div>

        {error ? (
          <ErrorState message={error} onRetry={() => void load()} />
        ) : !report ? (
          <LoadingState label="Menghitung kebutuhan stok..." variant="table" />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
              <article className="interactive rounded-xl bg-surface-lowest p-5 shadow-sm hover:shadow-lift">
                <h3 className="text-label-sm font-semibold uppercase tracking-wider text-secondary">
                  Produk Perlu Dibeli
                </h3>
                <p className="numeric mt-1 text-numeric-stat text-foreground">
                  {formatNumber(report.total_items)}
                </p>
              </article>
              <article className="interactive rounded-xl bg-destructive-container/50 p-5 shadow-sm hover:shadow-lift">
                <div className="flex items-start justify-between">
                  <h3 className="text-label-sm font-semibold uppercase tracking-wider text-destructive-onContainer">
                    Mendesak
                  </h3>
                  <IconWarning className="h-5 w-5 text-destructive-onContainer" />
                </div>
                <p className="numeric mt-1 text-numeric-stat text-destructive-onContainer">
                  {formatNumber(report.urgent_items)}
                </p>
                <p className="mt-1 text-body-sm text-destructive-onContainer">
                  Habis atau tersisa maksimal 3 hari
                </p>
              </article>
              <article className="interactive rounded-xl bg-surface-lowest p-5 shadow-sm hover:shadow-lift">
                <h3 className="text-label-sm font-semibold uppercase tracking-wider text-secondary">
                  Dasar Perhitungan
                </h3>
                <p className="mt-1 text-body-lg text-foreground">
                  Penjualan {report.lookback_days} hari terakhir
                </p>
                <p className="mt-1 text-body-sm text-secondary">
                  Untuk target {report.target_days} hari · per{" "}
                  {formatTanggal(report.generated_for)}
                </p>
              </article>
            </div>

            {report.explanation ? (
              <div className="flex gap-3 rounded-xl bg-surface-lowest p-5 shadow-sm">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-container text-primary-foreground">
                  <IconSparkle className="h-5 w-5" />
                </span>
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="text-headline-sm text-foreground">Ringkasan</span>
                  <p className="whitespace-pre-line text-body-lg text-foreground">
                    {report.explanation}
                  </p>
                  <p className="mt-1 text-body-sm text-secondary">
                    Seluruh angka di halaman ini dihitung oleh sistem. Asisten hanya
                    menjelaskannya.
                  </p>
                </div>
              </div>
            ) : null}

            {report.items.length === 0 ? (
              <EmptyState
                title="Belum ada yang perlu dibeli"
                description={`Semua produk aktif diperkirakan cukup untuk ${report.target_days} hari ke depan dan berada di atas batas stok minimum.`}
                action={
                  <Link
                    href="/stok"
                    className="text-label-md font-semibold text-primary-container hover:underline"
                  >
                    Lihat Manajemen Stok
                  </Link>
                }
              />
            ) : (
              <div className="overflow-hidden rounded-xl bg-surface-lowest shadow-sm">
                <div className="w-full overflow-x-auto">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="bg-surface-low text-label-sm uppercase tracking-wider text-secondary">
                        <th className="min-w-[220px] px-4 py-3.5 font-semibold">Produk</th>
                        <th className="px-4 py-3.5 text-right font-semibold">Sisa Stok</th>
                        <th className="px-4 py-3.5 text-right font-semibold">
                          Terjual {report.lookback_days} Hari
                        </th>
                        <th className="px-4 py-3.5 text-right font-semibold">Rata-rata / Hari</th>
                        <th className="px-4 py-3.5 text-right font-semibold">Perkiraan Bertahan</th>
                        <th className="px-4 py-3.5 text-right font-semibold">Saran Beli</th>
                        <th className="px-4 py-3.5 text-center font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-surface-low text-body-md">
                      {report.items.map((item) => {
                        const urgency = URGENCY[item.urgency];
                        return (
                          <tr
                            key={item.product_id}
                            className={`transition-colors hover:bg-surface-low/40 ${
                              item.urgency === "mendesak" ? "bg-destructive-container/20" : ""
                            }`}
                          >
                            <td className="px-4 py-4">
                              <div className="flex flex-col">
                                <span className="text-headline-sm text-foreground">
                                  {item.product_name}
                                </span>
                                <span className="text-label-sm text-secondary">{item.sku}</span>
                                <span className="mt-1 text-body-sm text-secondary">
                                  {item.reason}
                                </span>
                              </div>
                            </td>
                            <td
                              className={`numeric whitespace-nowrap px-4 py-4 text-right text-numeric-table font-semibold ${
                                item.stock === 0 ? "text-destructive" : "text-foreground"
                              }`}
                            >
                              {formatNumber(item.stock)} {item.unit}
                              <span className="block text-label-sm font-normal text-secondary">
                                min {formatNumber(item.min_stock)}
                              </span>
                            </td>
                            <td className="numeric px-4 py-4 text-right text-numeric-table text-secondary">
                              {formatNumber(item.sold_last_period)}
                            </td>
                            <td className="numeric px-4 py-4 text-right text-numeric-table text-secondary">
                              {item.avg_daily_sales.toLocaleString("id-ID")}
                            </td>
                            <td className="numeric whitespace-nowrap px-4 py-4 text-right text-numeric-table text-foreground">
                              {item.days_of_cover === null
                                ? "—"
                                : `${item.days_of_cover.toLocaleString("id-ID")} hari`}
                            </td>
                            <td className="numeric whitespace-nowrap px-4 py-4 text-right text-numeric-table font-bold text-primary-container">
                              {formatNumber(item.suggested_purchase)} {item.unit}
                            </td>
                            <td className="px-4 py-4 text-center">
                              <Badge tone={urgency.tone} dot>
                                {urgency.label}
                              </Badge>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <div className="bg-surface-low/30 px-4 py-3 text-body-sm text-secondary">
                  Saran beli mencakup kebutuhan {report.target_days} hari ke depan, dan sekaligus
                  mengembalikan stok ke batas minimum bila saat ini berada di bawahnya.
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}

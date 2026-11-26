"use client";

import Link from "next/link";
import * as React from "react";

import { AppShell } from "@/components/app-shell";
import { useAuth } from "@/components/auth-provider";
import { IconArrowRight, IconSearch } from "@/components/icons";
import { Badge, EmptyState, ErrorState, LoadingState } from "@/components/ui/feedback";
import { Input } from "@/components/ui/field";
import { api } from "@/lib/api";
import { formatNumber, formatRupiah, formatTanggalWaktu, isoDaysAgo, isoToday } from "@/lib/format";
import { PAYMENT_LABELS, type Sale } from "@/lib/types";

/**
 * Screen 7 — Riwayat transaksi (FR-15).
 *
 * A cashier sees only their own sales. That is enforced in the backend query,
 * not by filtering here, so typing a URL cannot reveal another cashier sale.
 */
export default function TransactionsPage() {
  const { user } = useAuth();

  const [sales, setSales] = React.useState<Sale[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState("");
  const [dateFrom, setDateFrom] = React.useState(isoDaysAgo(29));
  const [dateTo, setDateTo] = React.useState(isoToday());

  const load = React.useCallback(async () => {
    setError(null);
    try {
      setSales(await api.sales({ date_from: dateFrom, date_to: dateTo, limit: 200 }));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal memuat transaksi.");
    }
  }, [dateFrom, dateTo]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const visible = (sales ?? []).filter((sale) => {
    if (!search.trim()) return true;
    const needle = search.trim().toLowerCase();
    return (
      sale.invoice_no.toLowerCase().includes(needle) ||
      (sale.cashier_name ?? "").toLowerCase().includes(needle)
    );
  });

  const completed = visible.filter((sale) => sale.status === "completed");
  const revenue = completed.reduce((sum, sale) => sum + sale.total, 0);

  return (
    <AppShell title="Riwayat Transaksi">
      <div className="flex w-full flex-col gap-6">
        <div className="flex flex-col gap-1 rounded-xl bg-surface-lowest p-6 shadow-sm">
          <h2 className="text-headline-lg text-foreground">Riwayat Transaksi Kasir</h2>
          <p className="text-body-md text-secondary">
            {user?.role === "owner"
              ? "Seluruh transaksi outlet. Transaksi yang dibatalkan tetap tersimpan beserta alasannya."
              : "Transaksi yang Anda proses sendiri."}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <article className="interactive rounded-xl bg-surface-lowest p-5 shadow-sm hover:shadow-lift">
            <h3 className="text-label-sm font-semibold uppercase tracking-wider text-secondary">
              Omzet Periode Ini
            </h3>
            <p className="numeric mt-1 text-numeric-stat text-foreground">
              {formatRupiah(revenue)}
            </p>
            <p className="mt-1 text-body-sm text-secondary">Tidak termasuk transaksi dibatalkan</p>
          </article>
          <article className="interactive rounded-xl bg-surface-lowest p-5 shadow-sm hover:shadow-lift">
            <h3 className="text-label-sm font-semibold uppercase tracking-wider text-secondary">
              Transaksi Selesai
            </h3>
            <p className="numeric mt-1 text-numeric-stat text-foreground">
              {formatNumber(completed.length)}
            </p>
          </article>
          <article className="interactive rounded-xl bg-surface-lowest p-5 shadow-sm hover:shadow-lift">
            <h3 className="text-label-sm font-semibold uppercase tracking-wider text-secondary">
              Dibatalkan
            </h3>
            <p className="numeric mt-1 text-numeric-stat text-foreground">
              {formatNumber(visible.length - completed.length)}
            </p>
          </article>
        </div>

        <div className="flex flex-col gap-3 rounded-xl bg-surface-lowest p-4 shadow-sm lg:flex-row lg:items-end">
          <div className="relative flex-1">
            <IconSearch className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-secondary" />
            <Input
              className="pl-10"
              placeholder="Cari nomor invoice atau kasir..."
              aria-label="Cari transaksi"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <div className="flex items-end gap-3">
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
        </div>

        {error ? (
          <ErrorState message={error} onRetry={() => void load()} />
        ) : !sales ? (
          <LoadingState variant="table" />
        ) : visible.length === 0 ? (
          <EmptyState
            title="Belum ada transaksi pada periode ini"
            description="Ubah rentang tanggal, atau simpan transaksi baru dari halaman kasir."
          />
        ) : (
          <div className="overflow-hidden rounded-xl bg-surface-lowest shadow-sm">
            <div className="w-full overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="bg-surface-low text-label-sm uppercase tracking-wider text-secondary">
                    <th className="px-4 py-3.5 font-semibold">No. Invoice</th>
                    <th className="px-4 py-3.5 font-semibold">Waktu</th>
                    <th className="px-4 py-3.5 font-semibold">Kasir</th>
                    <th className="px-4 py-3.5 font-semibold">Pembayaran</th>
                    <th className="px-4 py-3.5 text-right font-semibold">Total</th>
                    <th className="px-4 py-3.5 text-center font-semibold">Status</th>
                    <th className="px-4 py-3.5 text-center font-semibold">Detail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-low text-body-md">
                  {visible.map((sale) => (
                    <tr
                      key={sale.id}
                      className={`transition-colors hover:bg-surface-low/40 ${
                        sale.status === "voided" ? "bg-destructive-container/20" : ""
                      }`}
                    >
                      <td className="numeric px-4 py-4 text-numeric-table font-semibold text-foreground">
                        {sale.invoice_no}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-body-sm text-secondary">
                        {formatTanggalWaktu(sale.created_at)}
                      </td>
                      <td className="px-4 py-4 text-body-md text-foreground">
                        {sale.cashier_name ?? "—"}
                      </td>
                      <td className="px-4 py-4">
                        <span className="inline-flex rounded-full bg-surface-container px-2.5 py-1 text-label-sm text-surface-onVariant">
                          {PAYMENT_LABELS[sale.payment_method]}
                        </span>
                      </td>
                      <td
                        className={`numeric px-4 py-4 text-right text-numeric-table font-bold ${
                          sale.status === "voided"
                            ? "text-secondary line-through"
                            : "text-foreground"
                        }`}
                      >
                        {formatRupiah(sale.total)}
                      </td>
                      <td className="px-4 py-4 text-center">
                        <Badge tone={sale.status === "voided" ? "danger" : "success"} dot>
                          {sale.status === "voided" ? "Dibatalkan" : "Selesai"}
                        </Badge>
                      </td>
                      <td className="px-4 py-4 text-center">
                        <Link
                          href={`/transaksi/${sale.id}`}
                          aria-label={`Lihat detail ${sale.invoice_no}`}
                          className="inline-flex items-center gap-1 text-label-md font-semibold text-primary-container transition-colors hover:text-primary"
                        >
                          Lihat
                          <IconArrowRight className="h-4 w-4" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="bg-surface-low/30 px-4 py-3 text-body-sm text-secondary">
              Menampilkan <strong className="text-foreground">{visible.length}</strong> transaksi.
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}

"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import * as React from "react";

import { AppShell } from "@/components/app-shell";
import { useAuth } from "@/components/auth-provider";
import { IconArrowLeft, IconBlock } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Alert, Badge, ErrorState, LoadingState } from "@/components/ui/feedback";
import { Field, Textarea } from "@/components/ui/field";
import { api } from "@/lib/api";
import { formatNumber, formatRupiah, formatTanggalWaktu } from "@/lib/format";
import { PAYMENT_LABELS, type SaleDetail } from "@/lib/types";

/**
 * Screen 7 detail — one transaction with its lines (FR-15), plus void (FR-16).
 *
 * A cashier opening someone else sale gets the same not-found answer as for a
 * sale that does not exist, which is what the backend returns. Voiding is owner
 * only, and the server enforces that too.
 */
export default function TransactionDetailPage() {
  const params = useParams<{ id: string }>();
  const saleId = Number(params.id);
  const { user } = useAuth();
  const isOwner = user?.role === "owner";

  const [sale, setSale] = React.useState<SaleDetail | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [voidOpen, setVoidOpen] = React.useState(false);
  const [reason, setReason] = React.useState("");
  const [voidError, setVoidError] = React.useState<string | null>(null);
  const [voiding, setVoiding] = React.useState(false);

  const load = React.useCallback(async () => {
    setError(null);
    try {
      setSale(await api.sale(saleId));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal memuat transaksi.");
    }
  }, [saleId]);

  React.useEffect(() => {
    if (Number.isFinite(saleId)) void load();
  }, [saleId, load]);

  async function handleVoid() {
    setVoidError(null);
    setVoiding(true);
    try {
      setSale(await api.voidSale(saleId, reason.trim()));
      setVoidOpen(false);
      setReason("");
    } catch (caught) {
      setVoidError(caught instanceof Error ? caught.message : "Gagal membatalkan transaksi.");
    } finally {
      setVoiding(false);
    }
  }

  const totalCost = sale?.items.reduce((sum, item) => sum + item.unit_cost * item.qty, 0) ?? 0;

  return (
    <AppShell title="Detail Transaksi">
      <div className="mx-auto flex max-w-4xl flex-col gap-4">
        <Link
          href="/transaksi"
          className="inline-flex w-fit items-center gap-2 text-body-md text-secondary transition-colors hover:text-foreground"
        >
          <IconArrowLeft className="h-4 w-4" />
          Kembali ke Riwayat Transaksi
        </Link>

        {error ? (
          <ErrorState message={error} onRetry={() => void load()} />
        ) : !sale ? (
          <LoadingState />
        ) : (
          <>
            <div className="rounded-xl bg-surface-lowest p-6 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-surface-container pb-5">
                <div className="flex flex-col gap-1">
                  <span className="text-label-sm uppercase tracking-wider text-secondary">
                    Nomor Invoice
                  </span>
                  <span className="numeric text-headline-lg text-foreground">
                    {sale.invoice_no}
                  </span>
                  <span className="text-body-sm text-secondary">
                    {formatTanggalWaktu(sale.created_at)}
                  </span>
                </div>
                <Badge tone={sale.status === "voided" ? "danger" : "success"} dot>
                  {sale.status === "voided" ? "Dibatalkan" : "Selesai"}
                </Badge>
              </div>

              {sale.status === "voided" && sale.void_reason ? (
                <Alert className="mt-5">
                  <span className="flex flex-col gap-0.5">
                    <span className="font-semibold">Transaksi ini dibatalkan</span>
                    <span>Alasan: {sale.void_reason}</span>
                    <span className="text-body-sm">
                      Stok sudah dikembalikan dan tercatat sebagai Retur Void di riwayat mutasi.
                    </span>
                  </span>
                </Alert>
              ) : null}

              <dl className="mt-5 grid gap-4 sm:grid-cols-3">
                <div className="rounded-lg border border-surface-container p-4">
                  <dt className="text-label-sm uppercase tracking-wider text-secondary">Kasir</dt>
                  <dd className="mt-1 text-body-lg text-foreground">{sale.cashier_name ?? "—"}</dd>
                </div>
                <div className="rounded-lg border border-surface-container p-4">
                  <dt className="text-label-sm uppercase tracking-wider text-secondary">
                    Metode Bayar
                  </dt>
                  <dd className="mt-1 text-body-lg text-foreground">
                    {PAYMENT_LABELS[sale.payment_method]}
                  </dd>
                </div>
                <div className="rounded-lg border border-surface-container p-4">
                  <dt className="text-label-sm uppercase tracking-wider text-secondary">
                    Jumlah Item
                  </dt>
                  <dd className="numeric mt-1 text-body-lg text-foreground">
                    {formatNumber(sale.items.reduce((sum, item) => sum + item.qty, 0))}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="overflow-hidden rounded-xl bg-surface-lowest shadow-sm">
              <div className="w-full overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="bg-surface-low text-label-sm uppercase tracking-wider text-secondary">
                      <th className="px-4 py-3.5 font-semibold">Produk</th>
                      <th className="px-4 py-3.5 text-right font-semibold">Harga Satuan</th>
                      <th className="px-4 py-3.5 text-right font-semibold">Jumlah</th>
                      <th className="px-4 py-3.5 text-right font-semibold">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-low text-body-md">
                    {sale.items.map((item) => (
                      <tr key={item.id}>
                        <td className="px-4 py-4 text-headline-sm text-foreground">
                          {item.product_name ?? "—"}
                        </td>
                        <td className="numeric px-4 py-4 text-right text-numeric-table text-secondary">
                          {formatRupiah(item.unit_price)}
                        </td>
                        <td className="numeric px-4 py-4 text-right text-numeric-table text-foreground">
                          {formatNumber(item.qty)}
                        </td>
                        <td className="numeric px-4 py-4 text-right text-numeric-table font-bold text-foreground">
                          {formatRupiah(item.subtotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-surface-low">
                      <td className="px-4 py-4 text-headline-md text-foreground" colSpan={3}>
                        Total
                      </td>
                      <td className="numeric px-4 py-4 text-right text-headline-md font-bold text-primary-container">
                        {formatRupiah(sale.total)}
                      </td>
                    </tr>
                    {isOwner ? (
                      <tr className="bg-surface-low/50">
                        <td className="px-4 py-3 text-body-sm text-secondary" colSpan={3}>
                          Laba kotor (harga jual dikurangi harga pokok saat transaksi)
                        </td>
                        <td className="numeric px-4 py-3 text-right text-numeric-table font-semibold text-foreground">
                          {formatRupiah(sale.total - totalCost)}
                        </td>
                      </tr>
                    ) : null}
                  </tfoot>
                </table>
              </div>
            </div>

            {isOwner && sale.status === "completed" ? (
              <div className="rounded-xl bg-surface-lowest p-6 shadow-sm">
                {!voidOpen ? (
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-col">
                      <h2 className="text-headline-md text-foreground">Batalkan Transaksi</h2>
                      <p className="text-body-sm text-secondary">
                        Transaksi tetap tersimpan di riwayat, dan stoknya dikembalikan.
                      </p>
                    </div>
                    <Button variant="outline" onClick={() => setVoidOpen(true)}>
                      <IconBlock className="h-4 w-4" />
                      Batalkan Transaksi
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-col">
                      <h2 className="text-headline-md text-foreground">
                        Konfirmasi pembatalan {sale.invoice_no}
                      </h2>
                      <p className="text-body-sm text-secondary">
                        Setelah dibatalkan, transaksi ini tidak dihitung sebagai omzet dan seluruh
                        stoknya dikembalikan. Pembatalan tidak dapat dibatalkan kembali.
                      </p>
                    </div>

                    {voidError ? <Alert>{voidError}</Alert> : null}

                    <Field
                      label="Alasan Pembatalan"
                      htmlFor="void-reason"
                      required
                      hint="Minimal 3 karakter, tersimpan permanen di riwayat."
                    >
                      <Textarea
                        id="void-reason"
                        value={reason}
                        onChange={(event) => setReason(event.target.value)}
                        placeholder="Pesanan dibatalkan pembeli sebelum disajikan."
                        minLength={3}
                        maxLength={500}
                        required
                      />
                    </Field>

                    <div className="flex justify-end gap-3">
                      <Button
                        variant="outline"
                        onClick={() => {
                          setVoidOpen(false);
                          setVoidError(null);
                        }}
                        disabled={voiding}
                      >
                        Batal
                      </Button>
                      <Button
                        variant="destructive"
                        onClick={() => void handleVoid()}
                        disabled={voiding || reason.trim().length < 3}
                      >
                        {voiding ? "Memproses..." : "Ya, batalkan transaksi"}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            ) : null}
          </>
        )}
      </div>
    </AppShell>
  );
}

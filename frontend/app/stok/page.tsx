"use client";

import * as React from "react";

import { AppShell } from "@/components/app-shell";
import { useAuth } from "@/components/auth-provider";
import { IconCheck, IconPlus, IconSearch, IconStock, IconWarning } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Alert, Badge, EmptyState, ErrorState, LoadingState, type Tone } from "@/components/ui/feedback";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { api } from "@/lib/api";
import { formatNumber, formatSigned, formatTanggalWaktu } from "@/lib/format";
import { MOVEMENT_LABELS, type MovementType, type Product, type StockMovement } from "@/lib/types";

type Tab = "history" | "in" | "adjust";

const MOVEMENT_TONES: Record<MovementType, Tone> = {
  in: "success",
  out: "primary",
  adjust: "warning",
  void_return: "danger",
};

/**
 * Screen 5 — Manajemen stok (FR-07, FR-08, FR-10).
 *
 * Layout follows docs/ui/stitch/05-manajemen-stok.jpg: KPI strip, three tabs
 * (history, stock in, opname), the adjustment form with a mandatory reason,
 * then the movement table.
 *
 * Not built, and recorded in docs/ui/coverage.md:
 * - the "Sisa Stok Akhir" column, which would need a running balance the data
 *   model does not store and cannot be computed correctly from a filtered page;
 * - "Kategori Opname" (penyusutan/kerusakan), which has no column in the PRD
 *   data model, where the reason is free text;
 * - "Akurasi Stok Outlet", which is a derived metric the PRD never defines.
 *
 * Recording stock is owner only. Both roles may read the history, because a
 * cashier needs to see stock (PRD section 3).
 */
export default function StockPage() {
  const { user } = useAuth();
  const isOwner = user?.role === "owner";

  const [tab, setTab] = React.useState<Tab>("history");
  const [movements, setMovements] = React.useState<StockMovement[] | null>(null);
  const [products, setProducts] = React.useState<Product[]>([]);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  const [search, setSearch] = React.useState("");
  const [typeFilter, setTypeFilter] = React.useState<MovementType | "">("");

  const load = React.useCallback(async () => {
    setError(null);
    try {
      const [rows, items] = await Promise.all([
        api.movements({ limit: 200 }),
        api.products({ include_inactive: true }),
      ]);
      setMovements(rows);
      setProducts(items);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal memuat mutasi stok.");
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  const visible = (movements ?? []).filter((movement) => {
    if (typeFilter && movement.type !== typeFilter) return false;
    if (!search.trim()) return true;
    const needle = search.trim().toLowerCase();
    return (
      (movement.product_name ?? "").toLowerCase().includes(needle) ||
      (movement.reason ?? "").toLowerCase().includes(needle)
    );
  });

  const lowStock = products.filter((product) => product.is_active && product.is_low_stock);
  const todayCount = (movements ?? []).filter(
    (movement) => new Date(movement.created_at).toDateString() === new Date().toDateString(),
  ).length;

  async function afterWrite(message: string) {
    setNotice(message);
    setTab("history");
    await load();
  }

  return (
    <AppShell title="Manajemen Stok">
      <div className="flex w-full flex-col gap-6">
        <div className="flex flex-col justify-between gap-4 rounded-xl bg-surface-lowest p-6 shadow-sm md:flex-row md:items-center">
          <div className="flex flex-col">
            <span className="text-label-sm font-semibold uppercase tracking-wider text-primary-container">
              Audit &amp; kontrol inventaris
            </span>
            <h2 className="text-headline-lg text-foreground">Manajemen &amp; Mutasi Stok</h2>
            <p className="mt-1 text-body-md text-secondary">
              Catat stok masuk, lakukan stock opname, dan telusuri setiap perubahan stok.
            </p>
          </div>
          {isOwner ? (
            <div className="flex flex-wrap gap-3">
              <Button variant="outline" onClick={() => setTab("in")}>
                <IconPlus className="h-4 w-4" />
                Catat Stok Masuk
              </Button>
              <Button onClick={() => setTab("adjust")}>
                <IconStock className="h-4 w-4" />
                Penyesuaian Stok
              </Button>
            </div>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <article className="interactive rounded-xl bg-surface-lowest p-5 shadow-sm hover:shadow-lift">
            <h3 className="text-label-sm font-semibold uppercase tracking-wider text-secondary">
              Mutasi Hari Ini
            </h3>
            <p className="numeric mt-1 text-numeric-stat text-foreground">
              {formatNumber(todayCount)}
            </p>
            <p className="mt-1 text-body-sm text-secondary">Dari 200 mutasi terbaru yang dimuat</p>
          </article>
          <article className="interactive rounded-xl bg-tertiary-fixed/30 p-5 shadow-sm hover:shadow-lift">
            <div className="flex items-start justify-between">
              <h3 className="text-label-sm font-semibold uppercase tracking-wider text-tertiary">
                Produk Perlu Perhatian
              </h3>
              <IconWarning className="h-5 w-5 text-tertiary" />
            </div>
            <p className="numeric mt-1 text-numeric-stat text-tertiary">
              {formatNumber(lowStock.length)}
            </p>
            <p className="mt-1 text-body-sm text-tertiary">Stok di bawah atau sama dengan minimum</p>
          </article>
          <article className="interactive rounded-xl bg-surface-lowest p-5 shadow-sm hover:shadow-lift">
            <h3 className="text-label-sm font-semibold uppercase tracking-wider text-secondary">
              Produk Aktif
            </h3>
            <p className="numeric mt-1 text-numeric-stat text-foreground">
              {formatNumber(products.filter((product) => product.is_active).length)}
            </p>
            <p className="mt-1 text-body-sm text-secondary">Tersedia untuk dijual di kasir</p>
          </article>
        </div>

        {notice ? <Alert tone="success">{notice}</Alert> : null}

        <div className="inline-flex w-fit gap-1 rounded-xl bg-surface-container p-1" role="tablist">
          {(
            [
              { value: "history", label: "Riwayat Mutasi" },
              ...(isOwner
                ? ([
                    { value: "in", label: "Stok Masuk" },
                    { value: "adjust", label: "Penyesuaian (Opname)" },
                  ] as const)
                : []),
            ] as { value: Tab; label: string }[]
          ).map((option) => (
            <button
              key={option.value}
              type="button"
              role="tab"
              aria-selected={tab === option.value}
              onClick={() => {
                setTab(option.value);
                setNotice(null);
              }}
              className={
                tab === option.value
                  ? "rounded-lg bg-surface-lowest px-4 py-2 text-label-md text-primary-container shadow-sm"
                  : "rounded-lg px-4 py-2 text-label-md text-secondary transition-colors hover:text-foreground"
              }
            >
              {option.label}
            </button>
          ))}
        </div>

        {tab === "in" && isOwner ? (
          <StockInForm products={products} onDone={afterWrite} />
        ) : null}
        {tab === "adjust" && isOwner ? (
          <StockAdjustForm products={products} onDone={afterWrite} />
        ) : null}

        {tab === "history" ? (
          <>
            <div className="flex flex-col gap-3 rounded-xl bg-surface-lowest p-4 shadow-sm sm:flex-row">
              <div className="relative flex-1">
                <IconSearch className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-secondary" />
                <Input
                  className="pl-10"
                  placeholder="Cari produk atau alasan mutasi..."
                  aria-label="Cari mutasi"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>
              <Select
                className="sm:w-56"
                aria-label="Filter jenis mutasi"
                value={typeFilter}
                onChange={(event) => setTypeFilter(event.target.value as MovementType | "")}
              >
                <option value="">Semua Jenis Mutasi</option>
                {Object.entries(MOVEMENT_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </div>

            {error ? (
              <ErrorState message={error} onRetry={() => void load()} />
            ) : !movements ? (
              <LoadingState variant="table" />
            ) : visible.length === 0 ? (
              <EmptyState
                title="Belum ada mutasi stok"
                description="Mutasi muncul setelah ada stok masuk, penyesuaian, atau transaksi kasir."
              />
            ) : (
              <div className="overflow-hidden rounded-xl bg-surface-lowest shadow-sm">
                <div className="w-full overflow-x-auto">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="bg-surface-low text-label-sm uppercase tracking-wider text-secondary">
                        <th className="px-4 py-3.5 font-semibold">Waktu</th>
                        <th className="min-w-[200px] px-4 py-3.5 font-semibold">Produk</th>
                        <th className="px-4 py-3.5 font-semibold">Jenis Mutasi</th>
                        <th className="px-4 py-3.5 text-right font-semibold">Jumlah</th>
                        <th className="min-w-[220px] px-4 py-3.5 font-semibold">Keterangan</th>
                        <th className="px-4 py-3.5 font-semibold">Pelaku</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-surface-low text-body-md">
                      {visible.map((movement) => {
                        // "out" stores the quantity sold; the stock went down by it.
                        const signed = movement.type === "out" ? -movement.qty : movement.qty;
                        return (
                          <tr key={movement.id} className="transition-colors duration-200 hover:bg-surface-low">
                            <td className="whitespace-nowrap px-4 py-3.5 text-body-sm text-secondary">
                              {formatTanggalWaktu(movement.created_at)}
                            </td>
                            <td className="px-4 py-3.5 text-headline-sm text-foreground">
                              {movement.product_name ?? "—"}
                            </td>
                            <td className="px-4 py-3.5">
                              <Badge tone={MOVEMENT_TONES[movement.type]} dot>
                                {MOVEMENT_LABELS[movement.type]}
                              </Badge>
                            </td>
                            <td
                              className={`numeric whitespace-nowrap px-4 py-3.5 text-right text-numeric-table font-bold ${
                                signed < 0 ? "text-destructive" : "text-success"
                              }`}
                            >
                              {formatSigned(signed)}
                            </td>
                            <td className="px-4 py-3.5 text-body-sm text-secondary">
                              {movement.reason ?? "—"}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3.5 text-body-sm text-foreground">
                              {movement.user_name ?? "—"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <div className="bg-surface-low/30 px-4 py-3 text-body-sm text-secondary">
                  Menampilkan <strong className="text-foreground">{visible.length}</strong> mutasi
                  dari 200 terbaru.
                </div>
              </div>
            )}
          </>
        ) : null}
      </div>
    </AppShell>
  );
}

/** FR-07 — record incoming stock. */
function StockInForm({
  products,
  onDone,
}: {
  products: Product[];
  onDone: (message: string) => Promise<void>;
}) {
  const [productId, setProductId] = React.useState("");
  const [qty, setQty] = React.useState("");
  const [reason, setReason] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  const selected = products.find((product) => String(product.id) === productId);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await api.stockIn(Number(productId), Number(qty), reason.trim() || undefined);
      setProductId("");
      setQty("");
      setReason("");
      await onDone("Stok masuk berhasil dicatat.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal menyimpan stok masuk.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5 rounded-xl bg-surface-lowest p-6 shadow-sm">
      <div className="flex flex-col">
        <h2 className="text-headline-md text-foreground">Catat Stok Masuk</h2>
        <p className="text-body-sm text-secondary">
          Penerimaan bahan atau produk dari supplier. Stok bertambah dan tercatat di riwayat.
        </p>
      </div>

      {error ? <Alert>{error}</Alert> : null}

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Pilih Produk" htmlFor="in-product" required>
          <Select
            id="in-product"
            value={productId}
            onChange={(event) => setProductId(event.target.value)}
            required
          >
            <option value="">Pilih produk...</option>
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.sku} — {product.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          label="Jumlah Masuk"
          htmlFor="in-qty"
          required
          hint={selected ? `Stok saat ini ${selected.stock} ${selected.unit}.` : "Harus lebih dari 0."}
        >
          <Input
            id="in-qty"
            className="numeric"
            type="number"
            min={1}
            step={1}
            value={qty}
            onChange={(event) => setQty(event.target.value)}
            required
          />
        </Field>
      </div>

      <Field label="Keterangan" htmlFor="in-reason" hint="Opsional, misalnya nomor surat jalan.">
        <Textarea
          id="in-reason"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder="Restock mingguan dari supplier"
          maxLength={500}
        />
      </Field>

      <div className="flex justify-end border-t border-surface-container pt-5">
        <Button type="submit" disabled={saving || !productId || !qty}>
          <IconCheck className="h-[18px] w-[18px]" />
          {saving ? "Menyimpan..." : "Simpan Stok Masuk"}
        </Button>
      </div>
    </form>
  );
}

/** FR-08 — stock opname with a mandatory reason. */
function StockAdjustForm({
  products,
  onDone,
}: {
  products: Product[];
  onDone: (message: string) => Promise<void>;
}) {
  const [productId, setProductId] = React.useState("");
  const [counted, setCounted] = React.useState("");
  const [reason, setReason] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  const selected = products.find((product) => String(product.id) === productId);
  const difference =
    selected && counted !== "" ? Number(counted) - selected.stock : null;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await api.stockAdjust(Number(productId), Number(counted), reason.trim());
      setProductId("");
      setCounted("");
      setReason("");
      await onDone("Penyesuaian stok berhasil disimpan.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal menyimpan penyesuaian.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5 rounded-xl bg-surface-lowest p-6 shadow-sm">
      <div className="flex flex-col">
        <h2 className="text-headline-md text-foreground">Penyesuaian Stok (Stock Opname)</h2>
        <p className="text-body-sm text-secondary">
          Koreksi selisih antara stok sistem dan hitungan fisik. Alasan wajib diisi karena
          penyesuaian menimpa catatan sistem.
        </p>
      </div>

      {error ? <Alert>{error}</Alert> : null}

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Pilih Produk" htmlFor="adj-product" required>
          <Select
            id="adj-product"
            value={productId}
            onChange={(event) => setProductId(event.target.value)}
            required
          >
            <option value="">Pilih produk...</option>
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.sku} — {product.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          label="Jumlah Hasil Hitung Fisik"
          htmlFor="adj-counted"
          required
          hint={
            selected
              ? `Stok sistem ${selected.stock} ${selected.unit}. Isi jumlah yang benar-benar ada.`
              : "Isi jumlah yang benar-benar ada di rak."
          }
        >
          <Input
            id="adj-counted"
            className="numeric"
            type="number"
            min={0}
            step={1}
            value={counted}
            onChange={(event) => setCounted(event.target.value)}
            required
          />
        </Field>
      </div>

      {difference !== null && selected ? (
        <div
          className={`flex items-center justify-between rounded-lg px-4 py-3 ${
            difference === 0
              ? "bg-surface-low text-secondary"
              : difference < 0
                ? "bg-destructive-container/50 text-destructive-onContainer"
                : "bg-success-container text-success-onContainer"
          }`}
        >
          <span className="text-body-md">Selisih yang akan dicatat</span>
          <span className="numeric text-headline-md">
            {difference === 0 ? "Tidak ada selisih" : `${formatSigned(difference)} ${selected.unit}`}
          </span>
        </div>
      ) : null}

      <Field
        label="Alasan Penyesuaian"
        htmlFor="adj-reason"
        required
        hint="Tersimpan permanen di riwayat mutasi, minimal 3 karakter."
      >
        <Textarea
          id="adj-reason"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder="2 cup tumpah saat jam sibuk sore."
          minLength={3}
          maxLength={500}
          required
        />
      </Field>

      <div className="flex justify-end border-t border-surface-container pt-5">
        <Button
          type="submit"
          disabled={saving || !productId || counted === "" || reason.trim().length < 3 || difference === 0}
        >
          <IconCheck className="h-[18px] w-[18px]" />
          {saving ? "Menyimpan..." : "Terapkan Penyesuaian"}
        </Button>
      </div>
    </form>
  );
}

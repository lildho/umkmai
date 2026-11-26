"use client";

import * as React from "react";

import { AppShell } from "@/components/app-shell";
import { FoodImage } from "@/components/food-image";
import {
  IconBank,
  IconCheckCircle,
  IconMinus,
  IconMoney,
  IconPlus,
  IconQris,
  IconSearch,
  IconTrash,
} from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Alert, Badge, EmptyState, ErrorState, LoadingState } from "@/components/ui/feedback";
import { Input } from "@/components/ui/field";
import { api } from "@/lib/api";
import { formatNumber, formatRupiah } from "@/lib/format";
import type { Category, PaymentMethod, Product, SaleDetail } from "@/lib/types";

type CartLine = { product: Product; qty: number };

const PAYMENTS: { value: PaymentMethod; label: string; icon: typeof IconMoney }[] = [
  { value: "cash", label: "Tunai", icon: IconMoney },
  { value: "qris_manual", label: "QRIS", icon: IconQris },
  { value: "transfer_manual", label: "Transfer", icon: IconBank },
];

/**
 * Screen 6 — Kasir / POS (FR-12, FR-13, FR-14).
 *
 * Layout follows docs/ui/stitch/06-kasir-pos.jpg: search, category tabs, a
 * product grid with stock badges and a sold-out state, and a cart panel that
 * stays visible with quantity steppers, the total, payment method and save.
 *
 * Touch sizing: the Stitch project has no tablet variant (deviation D2 in
 * docs/ui/coverage.md), so the large tap targets here are derived to satisfy
 * PRD section 9, which asks for a touch-friendly till with big buttons and an
 * always-visible cart summary.
 *
 * Not built, and recorded in docs/ui/coverage.md:
 * - dine-in vs takeaway, promo discount, per-item notes, barcode scanning and
 *   the cashier session badge, none of which exist in the PRD data model;
 * - the cash received and change helper, which the PRD never asks for.
 *
 * The client never sends prices. The server reads them from the products
 * inside the transaction that decrements stock.
 */
export default function PosPage() {
  const [products, setProducts] = React.useState<Product[] | null>(null);
  const [categories, setCategories] = React.useState<Category[]>([]);
  const [error, setError] = React.useState<string | null>(null);

  const [search, setSearch] = React.useState("");
  const [categoryId, setCategoryId] = React.useState<number | null>(null);
  const [cart, setCart] = React.useState<CartLine[]>([]);
  const [payment, setPayment] = React.useState<PaymentMethod>("cash");
  const [saving, setSaving] = React.useState(false);
  const [saleError, setSaleError] = React.useState<string | null>(null);
  const [lastSale, setLastSale] = React.useState<SaleDetail | null>(null);

  const load = React.useCallback(async () => {
    setError(null);
    try {
      const [rows, cats] = await Promise.all([
        // Only sellable products belong on the till.
        api.products({ include_inactive: false }),
        api.categories(),
      ]);
      setProducts(rows);
      setCategories(cats);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal memuat produk.");
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  const visible = (products ?? []).filter((product) => {
    if (categoryId !== null && product.category_id !== categoryId) return false;
    if (!search.trim()) return true;
    const needle = search.trim().toLowerCase();
    return (
      product.name.toLowerCase().includes(needle) || product.sku.toLowerCase().includes(needle)
    );
  });

  const total = cart.reduce((sum, line) => sum + line.product.price * line.qty, 0);
  const itemCount = cart.reduce((sum, line) => sum + line.qty, 0);

  function addToCart(product: Product) {
    setSaleError(null);
    setLastSale(null);
    setCart((previous) => {
      const existing = previous.find((line) => line.product.id === product.id);
      if (!existing) return [...previous, { product, qty: 1 }];
      // Never let the cart exceed what is on the shelf. The server checks this
      // again inside the transaction; this only avoids a pointless round trip.
      if (existing.qty >= product.stock) return previous;
      return previous.map((line) =>
        line.product.id === product.id ? { ...line, qty: line.qty + 1 } : line,
      );
    });
  }

  function changeQty(productId: number, delta: number) {
    setCart((previous) =>
      previous
        .map((line) => {
          if (line.product.id !== productId) return line;
          const next = Math.min(line.qty + delta, line.product.stock);
          return { ...line, qty: Math.max(0, next) };
        })
        .filter((line) => line.qty > 0),
    );
  }

  async function saveSale() {
    setSaleError(null);
    setSaving(true);
    try {
      const sale = await api.createSale(
        cart.map((line) => ({ product_id: line.product.id, qty: line.qty })),
        payment,
      );
      setLastSale(sale);
      setCart([]);
      await load();
    } catch (caught) {
      setSaleError(caught instanceof Error ? caught.message : "Gagal menyimpan transaksi.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell title="Kasir / Point of Sale">
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex flex-col gap-5">
          <div className="relative">
            <IconSearch className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-secondary" />
            <Input
              className="h-14 pl-12 text-body-lg"
              placeholder="Cari menu atau SKU..."
              aria-label="Cari menu"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCategoryId(null)}
              aria-pressed={categoryId === null}
              className={
                categoryId === null
                  ? "rounded-full bg-primary-container px-5 py-2.5 text-label-lg text-primary-foreground shadow-sm"
                  : "rounded-full bg-surface-lowest px-5 py-2.5 text-label-lg text-secondary shadow-sm transition-colors hover:text-foreground"
              }
            >
              Semua ({(products ?? []).length})
            </button>
            {categories.map((category) => {
              const count = (products ?? []).filter(
                (product) => product.category_id === category.id,
              ).length;
              if (count === 0) return null;
              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => setCategoryId(category.id)}
                  aria-pressed={categoryId === category.id}
                  className={
                    categoryId === category.id
                      ? "rounded-full bg-primary-container px-5 py-2.5 text-label-lg text-primary-foreground shadow-sm"
                      : "rounded-full bg-surface-lowest px-5 py-2.5 text-label-lg text-secondary shadow-sm transition-colors hover:text-foreground"
                  }
                >
                  {category.name} ({count})
                </button>
              );
            })}
          </div>

          {error ? (
            <ErrorState message={error} onRetry={() => void load()} />
          ) : !products ? (
            <LoadingState label="Memuat menu..." />
          ) : visible.length === 0 ? (
            <EmptyState
              title="Menu tidak ditemukan"
              description="Ubah kata kunci pencarian atau pilih kategori lain."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {visible.map((product, index) => {
                const inCart = cart.find((line) => line.product.id === product.id)?.qty ?? 0;
                const soldOut = product.stock <= 0;
                const maxed = inCart >= product.stock;
                return (
                  <article
                    key={product.id}
                    style={{ animationDelay: `${Math.min(index, 11) * 35}ms` }}
                    className={`stagger-item interactive group flex flex-col overflow-hidden rounded-xl bg-surface-lowest shadow-sm hover:shadow-lift ${
                      soldOut ? "opacity-70" : "cursor-pointer"
                    } ${inCart > 0 ? "ring-2 ring-primary-container" : ""}`}
                    onClick={() => {
                      if (!soldOut && !maxed) addToCart(product);
                    }}
                  >
                    <div className="relative">
                      <FoodImage
                        name={product.name}
                        category={product.category_name}
                        rounded="rounded-none"
                        className="h-28 w-full transition-transform duration-500 ease-smooth group-hover:scale-105"
                      />
                      <span className="absolute left-2.5 top-2.5 inline-flex rounded-full bg-surface-lowest/90 px-2.5 py-1 text-label-sm text-surface-onVariant backdrop-blur-sm">
                        {product.category_name ?? "Tanpa kategori"}
                      </span>
                      <span className="absolute right-2.5 top-2.5">
                        {soldOut ? (
                          <Badge tone="danger">Habis</Badge>
                        ) : (
                          <Badge tone={product.is_low_stock ? "warning" : "neutral"} dot>
                            Stok {formatNumber(product.stock)}
                          </Badge>
                        )}
                      </span>
                      {inCart > 0 ? (
                        <span
                          key={inCart}
                          className="absolute bottom-2.5 right-2.5 flex h-7 min-w-7 animate-pop items-center justify-center rounded-full bg-primary-container px-2 text-label-md text-primary-foreground shadow-lift"
                        >
                          {inCart}
                        </span>
                      ) : null}
                    </div>

                    <div className="flex flex-1 flex-col p-4">
                      <h3 className="text-headline-sm text-foreground transition-colors group-hover:text-primary-container">
                        {product.name}
                      </h3>
                      <p className="mt-0.5 text-body-sm text-secondary">
                        {product.sku} · per {product.unit}
                      </p>

                      <div className="mt-auto flex items-center justify-between gap-3 pt-4">
                        <span className="numeric text-headline-md font-bold text-primary-container">
                          {formatRupiah(product.price)}
                        </span>
                        <button
                          type="button"
                          disabled={soldOut || maxed}
                          onClick={(event) => {
                            event.stopPropagation();
                            addToCart(product);
                          }}
                          aria-label={`Tambah ${product.name} ke keranjang`}
                          className="pressable flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-surface-container text-foreground transition-all duration-200 ease-smooth group-hover:bg-primary-container group-hover:text-primary-foreground hover:rotate-90 disabled:cursor-not-allowed disabled:opacity-50 disabled:group-hover:bg-surface-container disabled:group-hover:text-foreground disabled:hover:rotate-0"
                        >
                          <IconPlus className="h-5 w-5" />
                        </button>
                      </div>

                      {maxed && !soldOut ? (
                        <p className="mt-2 animate-fade-in text-label-sm font-semibold text-tertiary">
                          Mencapai batas stok
                        </p>
                      ) : null}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Cart stays beside the grid and sticks while the grid scrolls. Below
            the two-column breakpoint it falls into normal flow, and the fixed
            summary bar further down keeps the total visible instead, so the
            cart never covers the product grid. */}
        <aside
          id="keranjang"
          className="z-30 mb-24 flex flex-col rounded-xl bg-surface-lowest shadow-md xl:sticky xl:top-20 xl:mb-0 xl:max-h-[calc(100vh-6rem)]"
        >
          <div className="flex items-center justify-between gap-2 border-b border-surface-container p-5">
            <div className="flex items-center gap-2">
              <h2 className="text-headline-md text-foreground">Keranjang Pesanan</h2>
              <Badge tone="primary">{itemCount} item</Badge>
            </div>
            {cart.length > 0 ? (
              <button
                type="button"
                onClick={() => setCart([])}
                className="inline-flex items-center gap-1.5 text-label-md text-secondary transition-colors hover:text-destructive"
              >
                <IconTrash className="h-4 w-4" />
                Kosongkan
              </button>
            ) : null}
          </div>

          <div className="flex-1 overflow-y-auto p-5">
            {saleError ? <Alert className="mb-4">{saleError}</Alert> : null}
            {lastSale ? (
              <Alert tone="success" className="mb-4">
                <span className="flex flex-col gap-0.5">
                  <span className="inline-flex items-center gap-2 font-semibold">
                    <IconCheckCircle className="h-4 w-4" />
                    Transaksi tersimpan
                  </span>
                  <span className="numeric">
                    {lastSale.invoice_no} · {formatRupiah(lastSale.total)}
                  </span>
                </span>
              </Alert>
            ) : null}

            {cart.length === 0 ? (
              <p className="py-10 text-center text-body-md text-secondary">
                Belum ada item. Pilih menu di sebelah kiri untuk mulai.
              </p>
            ) : (
              <ul className="flex flex-col gap-3">
                {cart.map((line) => (
                  <li key={line.product.id} className="rounded-xl bg-surface-low p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 flex-col">
                        <span className="text-headline-sm text-foreground">
                          {line.product.name}
                        </span>
                        <span className="numeric text-body-sm text-secondary">
                          {formatRupiah(line.product.price)} / {line.product.unit}
                        </span>
                      </div>
                      <span className="numeric shrink-0 text-headline-sm font-bold text-foreground">
                        {formatRupiah(line.product.price * line.qty)}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => changeQty(line.product.id, -1)}
                        aria-label={`Kurangi ${line.product.name}`}
                        className="flex h-11 w-11 items-center justify-center rounded-lg bg-surface-lowest text-foreground shadow-sm transition-colors hover:bg-surface-container"
                      >
                        <IconMinus className="h-4 w-4" />
                      </button>
                      <span className="numeric w-10 text-center text-headline-md text-foreground">
                        {line.qty}
                      </span>
                      <button
                        type="button"
                        disabled={line.qty >= line.product.stock}
                        onClick={() => changeQty(line.product.id, 1)}
                        aria-label={`Tambah ${line.product.name}`}
                        className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary-container text-primary-foreground transition-colors hover:bg-primary disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <IconPlus className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex flex-col gap-4 border-t border-surface-container p-5">
            <div className="flex items-center justify-between">
              <span className="text-headline-md text-foreground">Total Tagihan</span>
              <span className="numeric text-[26px] font-bold text-primary-container">
                {formatRupiah(total)}
              </span>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-label-md text-secondary">Metode Pembayaran</span>
              <div className="grid grid-cols-3 gap-2" role="group" aria-label="Metode pembayaran">
                {PAYMENTS.map((option) => {
                  const Glyph = option.icon;
                  const active = payment === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setPayment(option.value)}
                      className={`flex h-20 flex-col items-center justify-center gap-1.5 rounded-lg text-label-md transition-colors ${
                        active
                          ? "bg-surface-lowest text-primary-container shadow-[inset_0_0_0_2px_hsl(var(--primary-container))]"
                          : "bg-surface-low text-secondary hover:text-foreground"
                      }`}
                    >
                      <Glyph className="h-5 w-5" />
                      {option.label}
                    </button>
                  );
                })}
              </div>
              <p className="text-body-sm text-secondary">
                Metode bayar hanya dicatat sebagai label. Sistem ini tidak memproses pembayaran.
              </p>
            </div>

            <Button
              size="touch"
              className="w-full"
              disabled={cart.length === 0 || saving}
              onClick={() => void saveSale()}
            >
              <IconCheckCircle className="h-5 w-5" />
              {saving ? "Menyimpan..." : "Simpan Transaksi"}
            </Button>
          </div>
        </aside>
      </div>

      {/* PRD section 9 asks for the cart summary to stay visible on a tablet.
          The sticky column covers that on wide screens; this bar covers it on
          narrower ones without overlapping the grid. */}
      {cart.length > 0 ? (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-surface-container bg-surface-lowest/95 px-margin py-3 shadow-[0_-4px_12px_rgba(0,0,0,0.06)] backdrop-blur-md xl:hidden">
          <div className="flex items-center justify-between gap-4">
            <div className="flex flex-col">
              <span className="text-label-sm text-secondary">{itemCount} item di keranjang</span>
              <span className="numeric text-headline-md font-bold text-primary-container">
                {formatRupiah(total)}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <a
                href="#keranjang"
                className="rounded-lg px-3 py-2 text-label-md text-secondary transition-colors hover:text-foreground"
              >
                Lihat keranjang
              </a>
              <Button size="lg" disabled={saving} onClick={() => void saveSale()}>
                {saving ? "Menyimpan..." : "Simpan"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </AppShell>
  );
}

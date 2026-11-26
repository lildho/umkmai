"use client";

import Link from "next/link";
import * as React from "react";

import { AppShell } from "@/components/app-shell";
import { FoodImage } from "@/components/food-image";
import { useAuth } from "@/components/auth-provider";
import { IconBlock, IconCheck, IconEdit, IconPlus, IconSearch } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Badge, EmptyState, ErrorState, LoadingState, type Tone } from "@/components/ui/feedback";
import { Input, Select } from "@/components/ui/field";
import { api } from "@/lib/api";
import { formatNumber, formatRupiah } from "@/lib/format";
import type { Category, Product, StockStatus } from "@/lib/types";

const STOCK_FILTERS: { value: StockStatus; label: string }[] = [
  { value: "all", label: "Status Stok" },
  { value: "safe", label: "Stok Aman" },
  { value: "low", label: "Stok Menipis" },
  { value: "empty", label: "Stok Habis" },
];

function stockTone(product: Product): { tone: Tone; label: string } {
  if (product.stock === 0) return { tone: "danger", label: "Habis" };
  if (product.is_low_stock) return { tone: "warning", label: "Menipis" };
  return { tone: "neutral", label: "Aman" };
}

function marginPercent(product: Product): number | null {
  if (product.price <= 0) return null;
  return ((product.price - product.cost) / product.price) * 100;
}

/**
 * Screen 3 — Daftar produk (FR-04, FR-06).
 *
 * Readable by both roles; the create and edit controls are owner only, and the
 * server enforces that regardless of what is rendered here (FR-02).
 *
 * Layout follows docs/ui/stitch/03-daftar-produk.html: a header with the two
 * actions, a filter toolbar, then the table with SKU, product, category,
 * price, cost with margin, unit, stock and status.
 */
export default function ProductsPage() {
  const { user } = useAuth();
  const isOwner = user?.role === "owner";

  const [products, setProducts] = React.useState<Product[] | null>(null);
  const [categories, setCategories] = React.useState<Category[]>([]);
  const [error, setError] = React.useState<string | null>(null);

  const [search, setSearch] = React.useState("");
  const [categoryId, setCategoryId] = React.useState<string>("");
  const [stockStatus, setStockStatus] = React.useState<StockStatus>("all");

  const load = React.useCallback(async () => {
    setError(null);
    try {
      const [rows, cats] = await Promise.all([
        api.products({
          search: search.trim() || undefined,
          category_id: categoryId ? Number(categoryId) : undefined,
          stock_status: stockStatus,
        }),
        api.categories(),
      ]);
      setProducts(rows);
      setCategories(cats);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal memuat produk.");
    }
  }, [search, categoryId, stockStatus]);

  // Debounced so typing in the search box does not fire a request per keystroke.
  React.useEffect(() => {
    const timer = setTimeout(() => void load(), 250);
    return () => clearTimeout(timer);
  }, [load]);

  async function toggleActive(product: Product) {
    try {
      await api.updateProduct(product.id, { is_active: !product.is_active });
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal mengubah status produk.");
    }
  }

  return (
    <AppShell
      title="Daftar Produk"
      actions={
        isOwner ? (
          <Link href="/produk/baru">
            <Button size="sm">
              <IconPlus className="h-4 w-4" />
              Tambah Produk
            </Button>
          </Link>
        ) : null
      }
    >
      <div className="flex w-full flex-col gap-6">
        <div className="flex flex-col justify-between gap-4 rounded-xl bg-surface-lowest p-6 shadow-sm md:flex-row md:items-center">
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span aria-hidden="true" className="inline-block h-6 w-2.5 rounded-full bg-primary-container" />
              <h2 className="text-headline-lg text-foreground">Katalog Menu &amp; Produk</h2>
            </div>
            <p className="mt-1 text-body-md text-secondary">
              Kelola menu, harga jual, harga pokok, dan batas peringatan stok.
            </p>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-4 rounded-xl bg-surface-lowest p-4 shadow-sm md:flex-row md:items-center">
          <div className="flex flex-1 flex-wrap items-center gap-3">
            <div className="relative min-w-[240px] flex-1">
              <IconSearch className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-secondary" />
              <Input
                className="pl-10"
                placeholder="Cari nama atau SKU produk..."
                aria-label="Cari produk"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <Select
              className="min-w-[170px]"
              aria-label="Filter kategori"
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value)}
            >
              <option value="">Semua Kategori</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
            <Select
              className="min-w-[160px]"
              aria-label="Filter status stok"
              value={stockStatus}
              onChange={(event) => setStockStatus(event.target.value as StockStatus)}
            >
              {STOCK_FILTERS.map((filter) => (
                <option key={filter.value} value={filter.value}>
                  {filter.label}
                </option>
              ))}
            </Select>
          </div>
          {products ? (
            <div className="flex items-center gap-2 self-end rounded-lg bg-surface-low px-3 py-1.5 md:self-center">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-primary-container" />
              <span className="text-body-sm font-medium text-secondary">
                Menampilkan <strong className="text-foreground">{products.length}</strong> produk
              </span>
            </div>
          ) : null}
        </div>

        {error ? (
          <ErrorState message={error} onRetry={() => void load()} />
        ) : !products ? (
          <LoadingState variant="table" />
        ) : products.length === 0 ? (
          <EmptyState
            title="Tidak ada produk yang cocok"
            description="Ubah kata kunci atau filter, atau tambahkan produk baru."
            action={
              isOwner ? (
                <Link href="/produk/baru">
                  <Button size="sm">
                    <IconPlus className="h-4 w-4" />
                    Tambah Produk
                  </Button>
                </Link>
              ) : null
            }
          />
        ) : (
          <div className="overflow-hidden rounded-xl bg-surface-lowest shadow-sm">
            <div className="w-full overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="bg-surface-low text-label-sm uppercase tracking-wider text-secondary">
                    <th className="px-4 py-3.5 font-semibold">SKU</th>
                    <th className="min-w-[240px] px-4 py-3.5 font-semibold">Nama Produk</th>
                    <th className="px-4 py-3.5 font-semibold">Kategori</th>
                    <th className="px-4 py-3.5 text-right font-semibold">Harga Jual</th>
                    <th className="px-4 py-3.5 text-right font-semibold">Harga Pokok</th>
                    <th className="px-4 py-3.5 text-center font-semibold">Satuan</th>
                    <th className="px-4 py-3.5 text-right font-semibold">Sisa Stok</th>
                    <th className="px-4 py-3.5 text-center font-semibold">Status</th>
                    {isOwner ? <th className="px-4 py-3.5 text-center font-semibold">Aksi</th> : null}
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-low text-body-md text-foreground">
                  {products.map((product, index) => {
                    const stock = stockTone(product);
                    const margin = marginPercent(product);
                    return (
                      <tr
                        key={product.id}
                        style={{ animationDelay: `${Math.min(index, 14) * 25}ms` }}
                        className={`stagger-item transition-colors duration-200 hover:bg-surface-low ${
                          product.is_active ? "" : "opacity-75"
                        }`}
                      >
                        <td className="numeric px-4 py-4 text-numeric-table font-semibold text-secondary">
                          {product.sku}
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-3">
                            <FoodImage
                              name={product.name}
                              category={product.category_name}
                              rounded="rounded-lg"
                              width={120}
                              className="h-11 w-11 shrink-0 transition-transform duration-300 ease-smooth hover:scale-110"
                            />
                            <span
                              className={`text-headline-sm text-foreground ${
                                product.is_active ? "" : "line-through decoration-secondary/50"
                              }`}
                            >
                              {product.name}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <span className="inline-flex items-center rounded-full bg-surface-container px-2.5 py-1 text-label-sm font-medium text-surface-onVariant">
                            {product.category_name ?? "Tanpa kategori"}
                          </span>
                        </td>
                        <td className="numeric px-4 py-4 text-right text-numeric-table font-bold">
                          {formatRupiah(product.price)}
                        </td>
                        <td className="px-4 py-4 text-right">
                          <div className="flex flex-col items-end">
                            <span className="numeric text-numeric-table text-secondary">
                              {formatRupiah(product.cost)}
                            </span>
                            {margin !== null ? (
                              <span className="text-label-sm font-semibold text-primary-container">
                                {margin.toFixed(1)}% margin
                              </span>
                            ) : null}
                          </div>
                        </td>
                        <td className="px-4 py-4 text-center text-body-sm text-secondary">
                          {product.unit}
                        </td>
                        <td className="px-4 py-4 text-right">
                          <div className="flex flex-col items-end gap-1">
                            <span
                              className={`numeric text-numeric-table font-semibold ${
                                product.stock === 0
                                  ? "text-destructive"
                                  : product.is_low_stock
                                    ? "text-tertiary"
                                    : "text-foreground"
                              }`}
                            >
                              {formatNumber(product.stock)} {product.unit}
                            </span>
                            <Badge tone={stock.tone} dot>
                              {stock.label}
                            </Badge>
                          </div>
                        </td>
                        <td className="px-4 py-4 text-center">
                          <Badge tone={product.is_active ? "success" : "neutral"} dot>
                            {product.is_active ? "Aktif" : "Nonaktif"}
                          </Badge>
                        </td>
                        {isOwner ? (
                          <td className="px-4 py-4 text-center">
                            <div className="inline-flex items-center gap-1">
                              <Link
                                href={`/produk/${product.id}`}
                                title="Ubah produk"
                                aria-label={`Ubah ${product.name}`}
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-secondary transition-colors hover:bg-surface-low hover:text-primary-container"
                              >
                                <IconEdit className="h-[18px] w-[18px]" />
                              </Link>
                              <button
                                type="button"
                                onClick={() => void toggleActive(product)}
                                title={product.is_active ? "Nonaktifkan" : "Aktifkan kembali"}
                                aria-label={`${product.is_active ? "Nonaktifkan" : "Aktifkan"} ${product.name}`}
                                className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                                  product.is_active
                                    ? "text-secondary hover:bg-destructive-container/40 hover:text-destructive"
                                    : "text-secondary hover:bg-surface-low hover:text-primary-container"
                                }`}
                              >
                                {product.is_active ? (
                                  <IconBlock className="h-[18px] w-[18px]" />
                                ) : (
                                  <IconCheck className="h-[18px] w-[18px]" />
                                )}
                              </button>
                            </div>
                          </td>
                        ) : null}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}

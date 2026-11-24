"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";

import { IconArrowLeft, IconCheckCircle, IconTrending } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Alert, Badge, LoadingState } from "@/components/ui/feedback";
import { Field, Input, Select } from "@/components/ui/field";
import { api } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import type { Category, Product } from "@/lib/types";

/**
 * Screen 4 — Form tambah/ubah produk (FR-04). Owner only.
 *
 * Layout follows docs/ui/stitch/04-tambah-produk.jpg: three numbered sections
 * (identity, pricing with a live margin card, inventory control) and a sticky
 * footer with Batal and Simpan.
 *
 * The design also has a "Deskripsi Singkat / Catatan Racikan" textarea and a
 * barcode action. Neither has a column in the PRD data model (section 6), so
 * neither is built. Recorded in docs/ui/coverage.md.
 *
 * Stock is deliberately absent from this form: it only changes through the
 * stock screen or a sale, so every unit on hand has a movement explaining it
 * (FR-10).
 */
export function ProductForm({ productId }: { productId?: number }) {
  const router = useRouter();
  const editing = productId !== undefined;

  const [categories, setCategories] = React.useState<Category[]>([]);
  const [loaded, setLoaded] = React.useState(!editing);
  const [existing, setExisting] = React.useState<Product | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  const [sku, setSku] = React.useState("");
  const [name, setName] = React.useState("");
  const [unit, setUnit] = React.useState("porsi");
  const [categoryId, setCategoryId] = React.useState("");
  const [price, setPrice] = React.useState("");
  const [cost, setCost] = React.useState("");
  const [minStock, setMinStock] = React.useState("0");
  const [isActive, setIsActive] = React.useState(true);

  React.useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const cats = await api.categories();
        if (!cancelled) setCategories(cats);

        if (editing && productId !== undefined) {
          const product = await api.product(productId);
          if (cancelled) return;
          setExisting(product);
          setSku(product.sku);
          setName(product.name);
          setUnit(product.unit);
          setCategoryId(product.category_id ? String(product.category_id) : "");
          setPrice(String(product.price));
          setCost(String(product.cost));
          setMinStock(String(product.min_stock));
          setIsActive(product.is_active);
        }
      } catch (caught) {
        if (!cancelled) {
          setError(caught instanceof Error ? caught.message : "Gagal memuat data produk.");
        }
      } finally {
        if (!cancelled) setLoaded(true);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [editing, productId]);

  const priceValue = Number(price) || 0;
  const costValue = Number(cost) || 0;
  const marginRupiah = priceValue - costValue;
  const marginPercent = priceValue > 0 ? (marginRupiah / priceValue) * 100 : null;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (costValue > priceValue) {
      setError("Harga pokok lebih besar dari harga jual, sehingga produk ini akan rugi.");
      return;
    }

    setSaving(true);
    const payload = {
      sku: sku.trim(),
      name: name.trim(),
      unit: unit.trim(),
      category_id: categoryId ? Number(categoryId) : null,
      price: priceValue,
      cost: costValue,
      min_stock: Number(minStock) || 0,
      is_active: isActive,
    };

    try {
      if (editing && productId !== undefined) {
        await api.updateProduct(productId, payload);
      } else {
        await api.createProduct(payload);
      }
      router.push("/produk");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal menyimpan produk.");
      setSaving(false);
    }
  }

  if (!loaded) return <LoadingState label="Memuat formulir..." />;

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-4">
      <Link
        href="/produk"
        className="inline-flex w-fit items-center gap-2 text-body-md text-secondary transition-colors hover:text-foreground"
      >
        <IconArrowLeft className="h-4 w-4" />
        Kembali ke Daftar Produk
      </Link>

      <form onSubmit={handleSubmit} className="overflow-hidden rounded-xl bg-surface-lowest shadow-sm">
        <div className="flex flex-col gap-6 p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-3">
                <h2 className="text-headline-lg text-foreground">Informasi Produk &amp; Menu</h2>
                <Badge tone="primary">{editing ? "Mode: Ubah" : "Mode: Tambah Baru"}</Badge>
              </div>
              <p className="text-body-md text-secondary">
                Lengkapi identitas menu, harga jual, harga pokok, dan batas peringatan stok.
              </p>
            </div>
          </div>

          {error ? <Alert>{error}</Alert> : null}

          <section className="flex flex-col gap-5 border-t border-surface-container pt-6">
            <h3 className="flex items-center gap-2.5 text-headline-md text-foreground">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-surface-container text-label-md text-secondary">
                1
              </span>
              Identitas Produk
            </h3>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                label="SKU Produk"
                htmlFor="sku"
                required
                hint="Kode unik inventaris untuk kasir dan stok."
              >
                <Input
                  id="sku"
                  value={sku}
                  onChange={(event) => setSku(event.target.value)}
                  placeholder="KUL-MNM-07"
                  required
                  maxLength={40}
                />
              </Field>
              <Field
                label="Satuan Porsi"
                htmlFor="unit"
                required
                hint="Format takaran saat penyajian, misalnya porsi atau cup."
              >
                <Input
                  id="unit"
                  value={unit}
                  onChange={(event) => setUnit(event.target.value)}
                  placeholder="cup"
                  required
                  maxLength={20}
                />
              </Field>
            </div>

            <Field
              label="Nama Produk / Menu"
              htmlFor="name"
              required
              hint="Gunakan nama yang ringkas dan mudah dibaca kasir."
            >
              <Input
                id="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Kopi Susu Aren Spesial"
                required
                maxLength={160}
              />
            </Field>

            <Field label="Kategori Menu" htmlFor="category">
              <Select
                id="category"
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
              >
                <option value="">Tanpa kategori</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </Select>
            </Field>
          </section>

          <section className="flex flex-col gap-5 border-t border-surface-container pt-6">
            <div className="flex items-center justify-between gap-3">
              <h3 className="flex items-center gap-2.5 text-headline-md text-foreground">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-surface-container text-label-md text-secondary">
                  2
                </span>
                Penentuan Harga &amp; Margin
              </h3>
              <span className="text-label-sm uppercase tracking-wider text-secondary">
                Mata uang: IDR (Rp)
              </span>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                label="Harga Pokok (HPP)"
                htmlFor="cost"
                required
                hint="Estimasi modal bahan baku per satuan."
              >
                <div className="flex items-stretch">
                  <span className="flex items-center rounded-l-lg bg-surface-container px-3 text-body-md text-secondary">
                    Rp
                  </span>
                  <Input
                    id="cost"
                    className="numeric rounded-l-none text-right"
                    type="number"
                    min={0}
                    step={1}
                    value={cost}
                    onChange={(event) => setCost(event.target.value)}
                    placeholder="7500"
                    required
                  />
                </div>
              </Field>
              <Field
                label="Harga Jual Kasir"
                htmlFor="price"
                required
                hint="Harga yang tercantum di menu kasir."
              >
                <div className="flex items-stretch">
                  <span className="flex items-center rounded-l-lg bg-surface-container px-3 text-body-md text-secondary">
                    Rp
                  </span>
                  <Input
                    id="price"
                    className="numeric rounded-l-none text-right font-semibold text-primary-container"
                    type="number"
                    min={0}
                    step={1}
                    value={price}
                    onChange={(event) => setPrice(event.target.value)}
                    placeholder="18000"
                    required
                  />
                </div>
              </Field>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-primary-fixed/30 p-4">
              <div className="flex items-center gap-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-surface-lowest text-primary-container">
                  <IconTrending className="h-5 w-5" />
                </span>
                <div className="flex flex-col">
                  <span className="text-label-sm text-secondary">Estimasi margin laba kotor</span>
                  <span className="numeric text-[26px] font-bold leading-tight text-foreground">
                    {marginPercent === null ? "—" : `${marginPercent.toFixed(1)}%`}{" "}
                    <span className="text-body-md font-normal text-secondary">
                      ({formatRupiah(marginRupiah)} / {unit || "satuan"})
                    </span>
                  </span>
                </div>
              </div>
              {marginPercent === null ? null : (
                <Badge tone={marginPercent >= 30 ? "success" : marginPercent >= 0 ? "warning" : "danger"} dot>
                  {marginPercent >= 30
                    ? "Margin sehat"
                    : marginPercent >= 0
                      ? "Margin tipis"
                      : "Rugi"}
                </Badge>
              )}
            </div>
          </section>

          <section className="flex flex-col gap-5 border-t border-surface-container pt-6">
            <h3 className="flex items-center gap-2.5 text-headline-md text-foreground">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-surface-container text-label-md text-secondary">
                3
              </span>
              Kontrol Inventaris &amp; Ketersediaan
            </h3>

            <div className="grid items-start gap-5 sm:grid-cols-2">
              <Field
                label="Ambang Stok Minimum"
                htmlFor="min_stock"
                required
                hint="Peringatan otomatis aktif saat stok kurang dari atau sama dengan angka ini."
              >
                <Input
                  id="min_stock"
                  className="numeric"
                  type="number"
                  min={0}
                  step={1}
                  value={minStock}
                  onChange={(event) => setMinStock(event.target.value)}
                  required
                />
              </Field>

              <div className="flex flex-col">
                <span className="mb-1.5 text-label-md text-foreground">Visibilitas Kasir</span>
                <label className="flex cursor-pointer items-center justify-between gap-4 rounded-lg bg-surface-low p-4">
                  <span className="flex flex-col">
                    <span className="text-headline-sm text-foreground">Status Produk Aktif</span>
                    <span className="text-body-sm text-secondary">
                      Produk nonaktif tidak bisa dijual di kasir.
                    </span>
                  </span>
                  <span className="relative inline-flex shrink-0">
                    <input
                      type="checkbox"
                      className="peer sr-only"
                      checked={isActive}
                      onChange={(event) => setIsActive(event.target.checked)}
                    />
                    <span className="h-7 w-12 rounded-full bg-surface-highest transition-colors peer-checked:bg-primary-container peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2" />
                    <span className="absolute left-1 top-1 h-5 w-5 rounded-full bg-surface-lowest shadow transition-transform peer-checked:translate-x-5" />
                  </span>
                </label>
              </div>
            </div>

            {editing && existing ? (
              <p className="rounded-lg bg-surface-low px-4 py-3 text-body-sm text-secondary">
                Stok saat ini{" "}
                <strong className="numeric text-foreground">
                  {existing.stock} {existing.unit}
                </strong>
                . Stok hanya berubah lewat halaman Manajemen Stok atau transaksi kasir, supaya
                setiap perubahan punya riwayat mutasi.
              </p>
            ) : (
              <p className="rounded-lg bg-surface-low px-4 py-3 text-body-sm text-secondary">
                Produk baru dimulai dari stok 0. Tambahkan stok lewat halaman Manajemen Stok agar
                tercatat di riwayat mutasi.
              </p>
            )}
          </section>
        </div>

        <div className="flex justify-end gap-3 bg-surface-low px-6 py-5 sm:px-8">
          <Link href="/produk">
            <Button type="button" variant="outline" disabled={saving}>
              Batal
            </Button>
          </Link>
          <Button type="submit" disabled={saving}>
            <IconCheckCircle className="h-[18px] w-[18px]" />
            {saving ? "Menyimpan..." : "Simpan Produk"}
          </Button>
        </div>
      </form>
    </div>
  );
}

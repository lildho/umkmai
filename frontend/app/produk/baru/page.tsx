"use client";

import { AppShell } from "@/components/app-shell";
import { ProductForm } from "@/components/product-form";

/** Screen 4 — Tambah produk baru (FR-04). Owner only, enforced server-side. */
export default function NewProductPage() {
  return (
    <AppShell title="Tambah Produk Baru">
      <ProductForm />
    </AppShell>
  );
}

"use client";

import { useParams } from "next/navigation";

import { AppShell } from "@/components/app-shell";
import { ProductForm } from "@/components/product-form";
import { ErrorState } from "@/components/ui/feedback";

/** Screen 4 — Ubah produk (FR-04). Owner only, enforced server-side. */
export default function EditProductPage() {
  const params = useParams<{ id: string }>();
  const productId = Number(params.id);

  return (
    <AppShell title="Ubah Produk">
      {Number.isFinite(productId) ? (
        <ProductForm productId={productId} />
      ) : (
        <ErrorState message="Nomor produk tidak valid." />
      )}
    </AppShell>
  );
}

import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "Sistem Inventaris & Penjualan UMKM Kuliner",
  description:
    "Pencatatan stok dan penjualan UMKM kuliner dengan AI Business Assistant berbasis data.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}

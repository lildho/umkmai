import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "Sistem Inventaris dan Penjualan UMKM Kuliner",
  description:
    "Pencatatan stok dan penjualan untuk UMKM kuliner, dilengkapi AI Business Assistant.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}

import type { Metadata } from "next";

import { AuthProvider } from "@/components/auth-provider";

import "./globals.css";

export const metadata: Metadata = {
  title: "KulinerData — Inventaris & Penjualan UMKM Kuliner",
  description:
    "Pencatatan stok dan penjualan untuk UMKM kuliner, dilengkapi AI Business Assistant.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <head>
        {/* Plus Jakarta Sans is the only family in the Stitch design.
            Loaded with a stylesheet link rather than next/font/google, because
            next/font fetches the font at build time and the build container
            has no route to fonts.googleapis.com. The link loads in the browser
            instead, and falls back to the system sans if it cannot. */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font --
            the rule targets the pages router, where a font link reaches only
            one page. This is the App Router root layout, so the link applies
            to every page. */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="min-h-screen font-sans antialiased">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}

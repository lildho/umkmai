import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const layar = [
  "Login",
  "Dashboard",
  "Daftar produk",
  "Manajemen stok",
  "Kasir / POS",
  "Riwayat transaksi",
  "Laporan penjualan",
  "AI Assistant",
  "Rekomendasi restock",
  "Manajemen pengguna",
];

export default function HalamanBeranda() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-6 py-16">
      <header className="flex flex-col gap-2">
        <p className="text-sm font-medium text-primary">Scaffold awal</p>
        <h1 className="text-3xl font-semibold tracking-tight">
          Sistem Inventaris &amp; Penjualan UMKM Kuliner
        </h1>
        <p className="text-muted-foreground">
          Kerangka proyek sudah berjalan. Antarmuka sebenarnya dibangun pada fase berikutnya.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Layar yang direncanakan</CardTitle>
          <CardDescription>Mengacu pada PRD bagian 9.</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="grid gap-2 text-sm sm:grid-cols-2">
            {layar.map((nama) => (
              <li key={nama} className="rounded-md bg-muted px-3 py-2 text-muted-foreground">
                {nama}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Catatan data</CardTitle>
          <CardDescription>
            Seluruh data contoh pada sistem ini bersifat sintetis, bukan data usaha nyata.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild variant="outline">
            <a href="http://localhost:8000/health">Cek status backend</a>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}

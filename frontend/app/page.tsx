import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

/**
 * Phase 0 placeholder page. Phase 3 replaces it with the screens translated
 * from the Stitch design.
 */
export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-6 p-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">
          Sistem Inventaris dan Penjualan UMKM Kuliner
        </h1>
        <p className="text-muted-foreground">
          Scaffold awal. Tampilan akan mengikuti desain Stitch pada fase berikutnya.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Status pengerjaan</CardTitle>
          <CardDescription>Fase 0: scaffold proyek dan Docker Compose.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>
            Backend tersedia di <code className="rounded bg-muted px-1">http://localhost:8000</code>{" "}
            dengan endpoint <code className="rounded bg-muted px-1">/health</code>.
          </p>
          <p className="text-muted-foreground">
            Data contoh pada sistem ini bersifat sintetis, bukan data usaha nyata.
          </p>
        </CardContent>
      </Card>
    </main>
  );
}

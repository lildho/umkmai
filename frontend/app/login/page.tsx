"use client";

import { useRouter } from "next/navigation";
import * as React from "react";

import { useAuth } from "@/components/auth-provider";
import { IconArrowRight, IconCup } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { Field, Input } from "@/components/ui/field";

/**
 * Screen 1 — Login (FR-01).
 *
 * Layout follows docs/ui/stitch/01-login.html: a 420px card on a warm surface,
 * logo and subtitle, two fields, a full-width action, and a footer note telling
 * cashiers to ask the owner for a reset. That note matches FR-03, where only
 * the owner can reset a password; there is no self-service reset.
 *
 * The "Server Outlet Aktif - v2.4" badge in the Stitch design is not built. It
 * would need a real health signal to be honest. Recorded as D5 in
 * docs/ui/coverage.md.
 */
export default function LoginPage() {
  const { user, loading, signIn } = useAuth();
  const router = useRouter();

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (!loading && user) {
      router.replace(user.role === "owner" ? "/dashboard" : "/pos");
    }
  }, [user, loading, router]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const signedIn = await signIn(email.trim(), password);
      router.replace(signedIn.role === "owner" ? "/dashboard" : "/pos");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal masuk.");
      setSubmitting(false);
    }
  }

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-x-hidden bg-surface p-space-md lg:p-space-xl">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-surface-high/40 via-surface/60 to-surface"
      />

      <div className="relative z-10 flex w-full flex-col items-center">
        <div className="w-full max-w-[420px] rounded-xl bg-surface-lowest p-8 shadow-md sm:p-9">
          <div className="flex flex-col items-center text-center">
            <span className="mb-2.5 flex h-16 items-center justify-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-container text-primary-foreground shadow-sm">
                <IconCup className="h-7 w-7" />
              </span>
            </span>
            <p className="text-[22px] font-bold tracking-tight text-foreground">
              Kuliner<span className="text-primary-container">Data</span>
            </p>
            <p className="mt-1 max-w-[280px] text-body-sm leading-relaxed text-secondary">
              Sistem Inventaris &amp; Penjualan UMKM Kuliner
            </p>
          </div>

          <form className="mt-8 space-y-5" onSubmit={handleSubmit} noValidate>
            {error ? <Alert>{error}</Alert> : null}

            <Field label="Email" htmlFor="email">
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="pemilik@kuliner.id"
                className="h-11"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </Field>

            <Field label="Password" htmlFor="password">
              <div className="relative flex items-center">
                <Input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="h-11 pr-11 tracking-wider"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((previous) => !previous)}
                  className="absolute right-0 flex h-11 w-11 items-center justify-center text-secondary transition-colors hover:text-foreground focus:outline-none"
                >
                  <svg
                    aria-hidden="true"
                    className="h-5 w-5"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.75"
                    viewBox="0 0 24 24"
                  >
                    {showPassword ? (
                      <>
                        <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                        <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                        <path d="M6.61 6.61A13.5 13.5 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                        <line x1="2" x2="22" y1="2" y2="22" />
                      </>
                    ) : (
                      <>
                        <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                        <circle cx="12" cy="12" r="3" />
                      </>
                    )}
                  </svg>
                </button>
              </div>
            </Field>

            <div className="pt-2">
              <Button type="submit" size="lg" className="w-full" disabled={submitting}>
                {submitting ? "Memproses..." : "Masuk"}
                {submitting ? null : <IconArrowRight className="h-[18px] w-[18px]" />}
              </Button>
            </div>
          </form>

          <div className="-mx-8 -mb-8 mt-8 rounded-b-xl bg-surface-low/50 p-4 pt-5 text-center sm:-mx-9 sm:-mb-9">
            <p className="text-body-sm text-secondary">
              Hubungi Pemilik jika lupa password akun kasir.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}

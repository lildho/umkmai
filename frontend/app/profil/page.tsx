"use client";

import * as React from "react";

import { AppShell } from "@/components/app-shell";
import { useAuth } from "@/components/auth-provider";
import { IconCheckCircle, IconUser } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Alert, Badge } from "@/components/ui/feedback";
import { Field, Input } from "@/components/ui/field";
import { api } from "@/lib/api";
import { formatTanggal } from "@/lib/format";
import { ROLE_LABELS } from "@/lib/types";

const MIN_PASSWORD_LENGTH = 8;

function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase();
}

/**
 * Screen 12 — Profil dan ganti password. Available to both roles.
 *
 * Layout follows docs/ui/stitch/12-profil.jpg: a read-only account card, then
 * a change-password card with current, new and confirm fields.
 *
 * Not built from that design, and recorded in docs/ui/coverage.md:
 * - the user id badge, "Terdaftar Sejak", "Basis Penugasan" and the device
 *   session note have no backing in the PRD data model (section 6);
 * - the password strength meter is cosmetic and the PRD sets no policy beyond
 *   a minimum length, so the rule actually enforced is shown as plain text.
 */
export default function ProfilePage() {
  const { user, refresh } = useAuth();

  const [current, setCurrent] = React.useState("");
  const [next, setNext] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [done, setDone] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  function reset() {
    setCurrent("");
    setNext("");
    setConfirm("");
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setDone(false);

    if (next.length < MIN_PASSWORD_LENGTH) {
      setError(`Password baru minimal ${MIN_PASSWORD_LENGTH} karakter.`);
      return;
    }
    if (next !== confirm) {
      setError("Konfirmasi password baru tidak sama.");
      return;
    }
    if (next === current) {
      setError("Password baru harus berbeda dari password saat ini.");
      return;
    }

    setSaving(true);
    try {
      await api.changePassword(current, next);
      reset();
      setDone(true);
      await refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal mengganti password.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell title="Profil & Keamanan Akun">
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        <div className="rounded-xl bg-surface-lowest p-6 shadow-sm">
          <div className="flex items-start justify-between gap-4 border-b border-surface-container pb-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-container/10 text-primary-container">
                <IconUser className="h-5 w-5" />
              </span>
              <div className="flex flex-col">
                <h2 className="text-headline-md text-foreground">Informasi Akun</h2>
                <p className="text-body-sm text-secondary">
                  Data akun yang terdaftar pada sistem
                </p>
              </div>
            </div>
            <Badge>Hanya-Baca</Badge>
          </div>

          {user ? (
            <>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-surface-low p-5">
                <div className="flex items-center gap-4">
                  <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-container text-[18px] font-bold text-primary-foreground">
                    {initials(user.name)}
                  </span>
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <p className="text-headline-md text-foreground">{user.name}</p>
                      <Badge tone={user.is_active ? "success" : "danger"} dot>
                        {user.is_active ? "Aktif" : "Nonaktif"}
                      </Badge>
                    </div>
                    <p className="text-body-sm text-secondary">
                      {user.role === "owner"
                        ? "Penanggung jawab utama KulinerData"
                        : "Kasir outlet"}
                    </p>
                  </div>
                </div>
                <Badge tone="primary">{ROLE_LABELS[user.role]}</Badge>
              </div>

              <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="rounded-lg border border-surface-container p-4">
                  <dt className="text-label-sm uppercase tracking-wider text-secondary">
                    Nama Lengkap
                  </dt>
                  <dd className="mt-1 text-body-lg text-foreground">{user.name}</dd>
                </div>
                <div className="rounded-lg border border-surface-container p-4">
                  <dt className="text-label-sm uppercase tracking-wider text-secondary">
                    Alamat Email
                  </dt>
                  <dd className="mt-1 break-all text-body-lg text-foreground">{user.email}</dd>
                </div>
                <div className="rounded-lg border border-surface-container p-4 sm:col-span-2">
                  <dt className="text-label-sm uppercase tracking-wider text-secondary">
                    Peran &amp; Hak Akses
                  </dt>
                  <dd className="mt-1 text-body-md text-foreground">
                    <span className="font-semibold text-primary-container">
                      {ROLE_LABELS[user.role]}:
                    </span>{" "}
                    {user.role === "owner"
                      ? "akses ke seluruh modul, termasuk produk, stok, kasir, laporan, pembatalan transaksi, dan manajemen pengguna."
                      : "akses ke halaman kasir, riwayat transaksi miliknya sendiri, serta melihat produk dan stok."}
                  </dd>
                </div>
                <div className="rounded-lg border border-surface-container p-4">
                  <dt className="text-label-sm uppercase tracking-wider text-secondary">
                    Terdaftar Sejak
                  </dt>
                  <dd className="mt-1 text-body-lg text-foreground">
                    {formatTanggal(user.created_at)}
                  </dd>
                </div>
              </dl>

              <p className="mt-4 text-body-sm text-secondary">
                Nama dan email hanya dapat diubah oleh Pemilik melalui Manajemen Pengguna.
              </p>
            </>
          ) : null}
        </div>

        <form onSubmit={handleSubmit} className="rounded-xl bg-surface-lowest p-6 shadow-sm">
          <div className="border-b border-surface-container pb-4">
            <h2 className="text-headline-md text-foreground">Ganti Password</h2>
            <p className="text-body-sm text-secondary">
              Password saat ini wajib diisi, supaya sesi yang dicuri tidak bisa dipakai untuk
              mengunci Anda dari akun sendiri.
            </p>
          </div>

          <div className="mt-5 flex flex-col gap-5">
            {error ? <Alert>{error}</Alert> : null}
            {done ? (
              <Alert tone="success">
                <span className="inline-flex items-center gap-2">
                  <IconCheckCircle className="h-4 w-4" />
                  Password berhasil diperbarui.
                </span>
              </Alert>
            ) : null}

            <Field label="Password Saat Ini" htmlFor="current" required>
              <Input
                id="current"
                type="password"
                autoComplete="current-password"
                value={current}
                onChange={(event) => setCurrent(event.target.value)}
                required
              />
            </Field>

            <Field
              label="Password Baru"
              htmlFor="next"
              required
              hint={`Minimal ${MIN_PASSWORD_LENGTH} karakter.`}
            >
              <Input
                id="next"
                type="password"
                autoComplete="new-password"
                placeholder={`Minimal ${MIN_PASSWORD_LENGTH} karakter`}
                value={next}
                onChange={(event) => setNext(event.target.value)}
                required
              />
            </Field>

            <Field label="Konfirmasi Password Baru" htmlFor="confirm" required>
              <Input
                id="confirm"
                type="password"
                autoComplete="new-password"
                placeholder="Ulangi password baru Anda"
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
                required
              />
            </Field>

            <div className="flex justify-end gap-3 border-t border-surface-container pt-5">
              <Button type="button" variant="outline" onClick={reset} disabled={saving}>
                Batal
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Menyimpan..." : "Simpan Password Baru"}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </AppShell>
  );
}

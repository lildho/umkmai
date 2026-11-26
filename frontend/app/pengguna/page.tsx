"use client";

import * as React from "react";

import { AppShell } from "@/components/app-shell";
import { useAuth } from "@/components/auth-provider";
import { IconBlock, IconCheck, IconPlus, IconUser } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Alert, Badge, ErrorState, LoadingState } from "@/components/ui/feedback";
import { Field, Input, Select } from "@/components/ui/field";
import { api } from "@/lib/api";
import { formatTanggal } from "@/lib/format";
import { ROLE_LABELS, type User, type UserRole } from "@/lib/types";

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
 * Screen 11 — Manajemen pengguna (FR-03). Owner only.
 *
 * The owner can create accounts, rename or deactivate them, and reset a
 * password. The backend refuses an owner deactivating their own account, which
 * would otherwise lock every owner out; that control is also hidden here.
 */
export default function UsersPage() {
  const { user: currentUser } = useAuth();

  const [users, setUsers] = React.useState<User[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [creating, setCreating] = React.useState(false);
  const [resetFor, setResetFor] = React.useState<User | null>(null);

  const load = React.useCallback(async () => {
    setError(null);
    try {
      setUsers(await api.users());
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal memuat pengguna.");
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  async function toggleActive(target: User) {
    setError(null);
    try {
      await api.updateUser(target.id, { is_active: !target.is_active });
      setNotice(
        `Akun ${target.name} ${target.is_active ? "dinonaktifkan" : "diaktifkan kembali"}.`,
      );
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal mengubah status akun.");
    }
  }

  return (
    <AppShell
      title="Manajemen Pengguna"
      actions={
        <Button size="sm" onClick={() => setCreating((previous) => !previous)}>
          <IconPlus className="h-4 w-4" />
          Tambah Pengguna
        </Button>
      }
    >
      <div className="flex w-full flex-col gap-6">
        <div className="flex flex-col gap-1 rounded-xl bg-surface-lowest p-6 shadow-sm">
          <h2 className="text-headline-lg text-foreground">Akun &amp; Hak Akses</h2>
          <p className="text-body-md text-secondary">
            Pemilik memiliki akses penuh. Kasir hanya dapat membuka halaman kasir, melihat produk
            dan stok, serta riwayat transaksinya sendiri.
          </p>
        </div>

        {notice ? <Alert tone="success">{notice}</Alert> : null}
        {error ? <Alert>{error}</Alert> : null}

        {creating ? (
          <CreateUserForm
            onCancel={() => setCreating(false)}
            onCreated={async (name) => {
              setCreating(false);
              setNotice(`Akun ${name} berhasil dibuat.`);
              await load();
            }}
          />
        ) : null}

        {resetFor ? (
          <ResetPasswordForm
            target={resetFor}
            onCancel={() => setResetFor(null)}
            onDone={(name) => {
              setResetFor(null);
              setNotice(`Password akun ${name} berhasil direset.`);
            }}
          />
        ) : null}

        {!users ? (
          <LoadingState variant="table" />
        ) : users.length === 0 ? (
          <ErrorState message="Tidak ada akun yang dapat ditampilkan." onRetry={() => void load()} />
        ) : (
          <div className="overflow-hidden rounded-xl bg-surface-lowest shadow-sm">
            <div className="w-full overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="bg-surface-low text-label-sm uppercase tracking-wider text-secondary">
                    <th className="min-w-[220px] px-4 py-3.5 font-semibold">Nama</th>
                    <th className="px-4 py-3.5 font-semibold">Email</th>
                    <th className="px-4 py-3.5 font-semibold">Peran</th>
                    <th className="px-4 py-3.5 font-semibold">Terdaftar</th>
                    <th className="px-4 py-3.5 text-center font-semibold">Status</th>
                    <th className="px-4 py-3.5 text-center font-semibold">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-low text-body-md">
                  {users.map((row) => {
                    const self = row.id === currentUser?.id;
                    return (
                      <tr key={row.id} className="transition-colors duration-200 hover:bg-surface-low">
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-container text-[13px] font-bold text-primary-foreground">
                              {initials(row.name)}
                            </span>
                            <span className="flex flex-col">
                              <span className="text-headline-sm text-foreground">{row.name}</span>
                              {self ? (
                                <span className="text-label-sm text-secondary">Akun Anda</span>
                              ) : null}
                            </span>
                          </div>
                        </td>
                        <td className="break-all px-4 py-4 text-body-sm text-secondary">
                          {row.email}
                        </td>
                        <td className="px-4 py-4">
                          <Badge tone={row.role === "owner" ? "primary" : "neutral"}>
                            {ROLE_LABELS[row.role]}
                          </Badge>
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 text-body-sm text-secondary">
                          {formatTanggal(row.created_at)}
                        </td>
                        <td className="px-4 py-4 text-center">
                          <Badge tone={row.is_active ? "success" : "danger"} dot>
                            {row.is_active ? "Aktif" : "Nonaktif"}
                          </Badge>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => setResetFor(row)}
                              className="rounded-lg px-2.5 py-1.5 text-label-md text-secondary transition-colors hover:bg-surface-low hover:text-primary-container"
                            >
                              Reset Password
                            </button>
                            {self ? (
                              <span
                                title="Anda tidak dapat menonaktifkan akun sendiri"
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-secondary/40"
                              >
                                <IconBlock className="h-[18px] w-[18px]" />
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => void toggleActive(row)}
                                title={row.is_active ? "Nonaktifkan akun" : "Aktifkan kembali"}
                                aria-label={`${row.is_active ? "Nonaktifkan" : "Aktifkan"} ${row.name}`}
                                className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                                  row.is_active
                                    ? "text-secondary hover:bg-destructive-container/40 hover:text-destructive"
                                    : "text-secondary hover:bg-surface-low hover:text-primary-container"
                                }`}
                              >
                                {row.is_active ? (
                                  <IconBlock className="h-[18px] w-[18px]" />
                                ) : (
                                  <IconCheck className="h-[18px] w-[18px]" />
                                )}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}

function CreateUserForm({
  onCancel,
  onCreated,
}: {
  onCancel: () => void;
  onCreated: (name: string) => Promise<void>;
}) {
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [role, setRole] = React.useState<UserRole>("cashier");
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await api.createUser({ name: name.trim(), email: email.trim(), password, role });
      await onCreated(name.trim());
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal membuat akun.");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5 rounded-xl bg-surface-lowest p-6 shadow-sm">
      <div className="flex items-center gap-2.5">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-container/10 text-primary-container">
          <IconUser className="h-5 w-5" />
        </span>
        <div className="flex flex-col">
          <h2 className="text-headline-md text-foreground">Tambah Pengguna</h2>
          <p className="text-body-sm text-secondary">
            Akun baru langsung aktif dan dapat masuk dengan password ini.
          </p>
        </div>
      </div>

      {error ? <Alert>{error}</Alert> : null}

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Nama Lengkap" htmlFor="new-name" required>
          <Input
            id="new-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Siti Rahma"
            required
            maxLength={120}
          />
        </Field>
        <Field label="Email" htmlFor="new-email" required>
          <Input
            id="new-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="kasir@kuliner.id"
            required
          />
        </Field>
        <Field
          label="Password Awal"
          htmlFor="new-password"
          required
          hint={`Minimal ${MIN_PASSWORD_LENGTH} karakter. Sampaikan langsung ke pemilik akun.`}
        >
          <Input
            id="new-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={MIN_PASSWORD_LENGTH}
            required
          />
        </Field>
        <Field label="Peran" htmlFor="new-role" required>
          <Select
            id="new-role"
            value={role}
            onChange={(event) => setRole(event.target.value as UserRole)}
          >
            <option value="cashier">Kasir</option>
            <option value="owner">Pemilik</option>
          </Select>
        </Field>
      </div>

      <div className="flex justify-end gap-3 border-t border-surface-container pt-5">
        <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
          Batal
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? "Menyimpan..." : "Simpan Akun"}
        </Button>
      </div>
    </form>
  );
}

function ResetPasswordForm({
  target,
  onCancel,
  onDone,
}: {
  target: User;
  onCancel: () => void;
  onDone: (name: string) => void;
}) {
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await api.resetPassword(target.id, password);
      onDone(target.name);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal mereset password.");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5 rounded-xl bg-surface-lowest p-6 shadow-sm">
      <div className="flex flex-col">
        <h2 className="text-headline-md text-foreground">Reset Password: {target.name}</h2>
        <p className="text-body-sm text-secondary">
          Password lama langsung tidak berlaku. Sampaikan password baru ini langsung kepada yang
          bersangkutan.
        </p>
      </div>

      {error ? <Alert>{error}</Alert> : null}

      <Field
        label="Password Baru"
        htmlFor="reset-password"
        required
        hint={`Minimal ${MIN_PASSWORD_LENGTH} karakter.`}
      >
        <Input
          id="reset-password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          minLength={MIN_PASSWORD_LENGTH}
          required
        />
      </Field>

      <div className="flex justify-end gap-3 border-t border-surface-container pt-5">
        <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
          Batal
        </Button>
        <Button type="submit" disabled={saving || password.length < MIN_PASSWORD_LENGTH}>
          {saving ? "Menyimpan..." : "Reset Password"}
        </Button>
      </div>
    </form>
  );
}

"use client";

import * as React from "react";

import { AppShell } from "@/components/app-shell";
import { useAuth } from "@/components/auth-provider";
import {
  IconArrowRight,
  IconCheckCircle,
  IconSparkle,
  IconWarning,
} from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Alert, Badge } from "@/components/ui/feedback";
import { api } from "@/lib/api";
import { formatNumber, formatRupiah, formatWaktu } from "@/lib/format";
import type { AskResponse } from "@/lib/types";

type Turn = {
  id: string;
  question: string;
  asked_at: string;
  answer: AskResponse | null;
  error: string | null;
};

const SUGGESTIONS = [
  "Berapa total omzet 7 hari terakhir?",
  "Lima produk terlaris bulan ini apa saja?",
  "Produk apa yang stoknya menipis?",
  "Berapa omzet per kategori bulan ini?",
];

/** A column holding whole Rupiah, judged by its name. */
function isMoney(column: string): boolean {
  return /omzet|total|subtotal|harga|price|revenue|laba|profit|pendapatan|nilai/i.test(column);
}

function formatCell(column: string, value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "number") {
    return isMoney(column) ? formatRupiah(value) : formatNumber(value);
  }
  return String(value);
}

/**
 * Screen 9 — AI Business Assistant (FR-20 to FR-25). Owner only.
 *
 * Layout follows docs/ui/stitch/09-ai-assistant.jpg: a read-only badge, a chat
 * thread, an answer card with a collapsible SQL block, the result table, a bar
 * visualisation and a feedback control.
 *
 * The SQL is shown on purpose (FR-21). PRD section 1 calls the assistant
 * transparent, and an owner who can read the query can judge the answer.
 *
 * Not built, and recorded in docs/ui/coverage.md: "Salin Ringkasan", "Bagikan
 * Laporan", the aggregate thumbs-up count, and the live database-connection
 * badge, which has no endpoint behind it and would be a decorative green dot.
 */
export default function AiAssistantPage() {
  const { user } = useAuth();
  const [turns, setTurns] = React.useState<Turn[]>([]);
  const [question, setQuestion] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const endRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns, busy]);

  async function send(text: string) {
    const trimmed = text.trim();
    if (trimmed.length < 3 || busy) return;

    const id = `${Date.now()}`;
    setTurns((previous) => [
      ...previous,
      { id, question: trimmed, asked_at: new Date().toISOString(), answer: null, error: null },
    ]);
    setQuestion("");
    setBusy(true);

    try {
      const answer = await api.ask(trimmed);
      setTurns((previous) =>
        previous.map((turn) => (turn.id === id ? { ...turn, answer } : turn)),
      );
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "Gagal menghubungi asisten.";
      setTurns((previous) =>
        previous.map((turn) => (turn.id === id ? { ...turn, error: message } : turn)),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell
      title="AI Business Assistant"
      actions={
        turns.length > 0 ? (
          <Button size="sm" variant="outline" onClick={() => setTurns([])} disabled={busy}>
            Percakapan Baru
          </Button>
        ) : null
      }
    >
      <div className="mx-auto flex max-w-4xl flex-col gap-5">
        <div className="flex flex-wrap items-start justify-between gap-4 rounded-xl bg-surface-lowest p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-container text-primary-foreground">
              <IconSparkle className="h-6 w-6" />
            </span>
            <div className="flex flex-col">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-headline-lg text-foreground">AI Business Assistant</h2>
                <Badge tone="success" dot>
                  Mode Baca-Saja
                </Badge>
              </div>
              <p className="mt-0.5 text-body-md text-secondary">
                Tanya tentang penjualan dan stok dalam bahasa sehari-hari.
              </p>
            </div>
          </div>
        </div>

        <Alert tone="neutral">
          Asisten ini hanya dapat <strong>membaca</strong> data penjualan dan stok lewat tiga
          tampilan terbatas. Ia tidak bisa mengubah, menambah, atau menghapus apa pun, dan tidak
          punya akses ke data pengguna maupun password.
        </Alert>

        <div className="flex flex-col gap-5">
          {turns.length === 0 ? (
            <div className="rounded-xl bg-surface-lowest p-8 text-center shadow-sm">
              <p className="text-headline-sm text-foreground">Mulai dari pertanyaan ini</p>
              <p className="mt-1 text-body-md text-secondary">
                Atau ketik pertanyaan Anda sendiri di bawah.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => void send(suggestion)}
                    className="rounded-full bg-surface-low px-4 py-2 text-label-md text-secondary transition-colors hover:bg-surface-container hover:text-foreground"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {turns.map((turn) => (
            <div key={turn.id} className="flex flex-col gap-4">
              <div className="flex justify-end">
                <div className="flex max-w-[85%] flex-col items-end gap-1">
                  <span className="text-label-sm text-secondary">
                    {formatWaktu(turn.asked_at)} · {user?.name}
                  </span>
                  <p className="rounded-xl rounded-tr-sm bg-primary-container px-5 py-3 text-body-lg text-primary-foreground">
                    {turn.question}
                  </p>
                </div>
              </div>

              {turn.error ? (
                <Alert>{turn.error}</Alert>
              ) : turn.answer ? (
                <AnswerCard answer={turn.answer} />
              ) : (
                <div className="flex items-center gap-3 rounded-xl bg-surface-lowest p-5 text-body-md text-secondary shadow-sm">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-surface-container border-t-primary-container" />
                  Menyusun jawaban...
                </div>
              )}
            </div>
          ))}
          <div ref={endRef} />
        </div>

        <form
          className="sticky bottom-4 flex flex-col gap-2 rounded-xl bg-surface-lowest p-4 shadow-md"
          onSubmit={(event) => {
            event.preventDefault();
            void send(question);
          }}
        >
          <div className="flex items-end gap-3">
            <textarea
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void send(question);
                }
              }}
              rows={2}
              maxLength={500}
              disabled={busy}
              placeholder="Contoh: menu apa yang paling laris minggu ini?"
              aria-label="Pertanyaan untuk asisten"
              className="min-h-[52px] flex-1 resize-none rounded-lg bg-surface-low/40 px-4 py-3 text-body-lg text-foreground placeholder:text-secondary/70 shadow-[inset_0_0_0_1px_hsl(var(--surface-container-highest))] transition-all focus:bg-surface-lowest focus:outline-none focus:shadow-[inset_0_0_0_1.5px_hsl(var(--primary-container))] disabled:opacity-60"
            />
            <Button type="submit" size="lg" disabled={busy || question.trim().length < 3}>
              {busy ? "Memproses..." : "Kirim"}
              {busy ? null : <IconArrowRight className="h-[18px] w-[18px]" />}
            </Button>
          </div>
          <p className="text-body-sm text-secondary">
            Tekan Enter untuk mengirim, Shift+Enter untuk baris baru.
          </p>
        </form>
      </div>
    </AppShell>
  );
}

function AnswerCard({ answer }: { answer: AskResponse }) {
  const [showSql, setShowSql] = React.useState(false);
  const [feedback, setFeedback] = React.useState<boolean | null>(null);
  const [sending, setSending] = React.useState(false);

  const blocked = answer.status === "blocked";
  const failed = answer.status === "error";

  async function rate(helpful: boolean) {
    if (sending) return;
    setSending(true);
    try {
      await api.aiFeedback(answer.log_id, helpful);
      setFeedback(helpful);
    } catch {
      // Feedback is FR-25 at priority S. Losing it must not disturb the answer.
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex gap-3">
      <span
        className={`mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
          blocked || failed
            ? "bg-tertiary-fixed text-tertiary"
            : "bg-primary-container text-primary-foreground"
        }`}
      >
        {blocked || failed ? (
          <IconWarning className="h-5 w-5" />
        ) : (
          <IconSparkle className="h-5 w-5" />
        )}
      </span>

      <div className="flex min-w-0 flex-1 flex-col gap-4 rounded-xl rounded-tl-sm bg-surface-lowest p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-surface-container pb-3">
          <div className="flex items-center gap-2">
            <span className="text-headline-sm text-foreground">KulinerData AI</span>
            {blocked ? (
              <Badge tone="warning">Ditolak</Badge>
            ) : failed ? (
              <Badge tone="danger">Gagal</Badge>
            ) : (
              <Badge tone="success">Selesai</Badge>
            )}
            {answer.repaired ? <Badge tone="neutral">SQL diperbaiki 1x</Badge> : null}
          </div>
          <span className="numeric text-label-sm text-secondary">
            {(answer.latency_ms / 1000).toFixed(1)} detik
          </span>
        </div>

        <p className="whitespace-pre-line text-body-lg text-foreground">{answer.answer}</p>

        {answer.notes.length > 0 ? (
          <ul className="flex flex-col gap-1 rounded-lg bg-surface-low px-4 py-3">
            {answer.notes.map((note) => (
              <li key={note} className="text-body-sm text-secondary">
                {note}
              </li>
            ))}
          </ul>
        ) : null}

        {answer.sql ? (
          <div className="overflow-hidden rounded-lg bg-surface-low">
            <button
              type="button"
              onClick={() => setShowSql((previous) => !previous)}
              aria-expanded={showSql}
              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-container"
            >
              <span className="flex items-center gap-2">
                <span className="text-label-lg text-foreground">Query yang dijalankan</span>
                <Badge tone="success">Read-only</Badge>
              </span>
              <span className="text-label-md text-primary-container">
                {showSql ? "Sembunyikan" : "Tampilkan"}
              </span>
            </button>
            {showSql ? (
              <pre className="overflow-x-auto border-t border-surface-container px-4 py-3 text-body-sm text-foreground">
                <code>{answer.sql}</code>
              </pre>
            ) : null}
          </div>
        ) : null}

        {answer.rows.length > 0 ? (
          <>
            <div className="overflow-hidden rounded-lg border border-surface-container">
              <div className="w-full overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="bg-surface-low text-label-sm uppercase tracking-wider text-secondary">
                      {answer.columns.map((column) => (
                        <th key={column} className="px-4 py-2.5 font-semibold">
                          {column.replace(/_/g, " ")}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-low text-body-md">
                    {answer.rows.map((row, index) => (
                      <tr key={index} className="hover:bg-surface-low/40">
                        {answer.columns.map((column) => (
                          <td
                            key={column}
                            className={`px-4 py-2.5 ${
                              typeof row[column] === "number"
                                ? "numeric text-right text-numeric-table"
                                : "text-foreground"
                            }`}
                          >
                            {formatCell(column, row[column])}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <p className="text-body-sm text-secondary">
              {formatNumber(answer.row_count)} baris ditemukan.
            </p>
            {answer.chart === "bar" ? <BarVisualisation answer={answer} /> : null}
          </>
        ) : null}

        {!blocked && !failed ? (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-surface-container pt-3">
            <span className="text-body-sm text-secondary">
              Apakah jawaban ini membantu?
            </span>
            {feedback === null ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void rate(true)}
                  disabled={sending}
                  className="rounded-lg bg-surface-low px-3 py-1.5 text-label-md text-secondary transition-colors hover:bg-success-container hover:text-success-onContainer disabled:opacity-50"
                >
                  Ya, membantu
                </button>
                <button
                  type="button"
                  onClick={() => void rate(false)}
                  disabled={sending}
                  className="rounded-lg bg-surface-low px-3 py-1.5 text-label-md text-secondary transition-colors hover:bg-destructive-container hover:text-destructive-onContainer disabled:opacity-50"
                >
                  Belum membantu
                </button>
              </div>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-label-md text-secondary">
                <IconCheckCircle className="h-4 w-4" />
                Terima kasih atas masukannya.
              </span>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/**
 * Bars for the first numeric column, shown when the model suggests chart "bar".
 *
 * Drawn from the rows the query actually returned, so the picture and the table
 * can never disagree.
 */
function BarVisualisation({ answer }: { answer: AskResponse }) {
  const labelColumn = answer.columns.find(
    (column) => typeof answer.rows[0]?.[column] === "string",
  );
  const valueColumn = answer.columns.find(
    (column) => typeof answer.rows[0]?.[column] === "number",
  );
  if (!labelColumn || !valueColumn) return null;

  const values = answer.rows.map((row) => Number(row[valueColumn]) || 0);
  const max = Math.max(...values, 1);

  return (
    <div className="flex flex-col gap-3 rounded-lg bg-surface-low p-4">
      <p className="text-label-lg text-foreground">
        Perbandingan {valueColumn.replace(/_/g, " ")}
      </p>
      {answer.rows.slice(0, 10).map((row, index) => {
        const value = Number(row[valueColumn]) || 0;
        const share = Math.round((value / max) * 100);
        return (
          <div key={index} className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-3">
              <span className="truncate text-body-sm text-foreground">
                {index + 1}. {String(row[labelColumn])}
              </span>
              <span className="numeric shrink-0 text-label-md text-primary-container">
                {formatCell(valueColumn, value)} ({share}%)
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-container">
              <div
                className="h-full rounded-full bg-primary-container"
                style={{ width: `${share}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

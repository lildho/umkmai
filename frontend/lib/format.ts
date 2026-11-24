/** Formatting helpers for Indonesian user-facing text (NFR-03). */

const RUPIAH = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const NUMBER = new Intl.NumberFormat("id-ID");

/** Format whole Rupiah, for example 12500 becomes "Rp 12.500". */
export function formatRupiah(value: number): string {
  // Intl puts a non-breaking space after "Rp"; use a normal one so the text
  // copies and wraps the way the design shows it.
  return RUPIAH.format(value).replace(/ /g, " ");
}

/** Format a plain number with Indonesian thousands separators. */
export function formatNumber(value: number): string {
  return NUMBER.format(value);
}

/** Format a signed quantity, for example -3 becomes "-3" and 3 becomes "+3". */
export function formatSigned(value: number): string {
  return `${value > 0 ? "+" : ""}${NUMBER.format(value)}`;
}

/** Format a date as "24 November 2026". */
export function formatTanggal(value: Date | string): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(toDate(value));
}

/** Format a date compactly as "24 Nov 2026". */
export function formatTanggalSingkat(value: Date | string): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(toDate(value));
}

/** Format a date and time as "24 Nov 2026, 14.05". */
export function formatTanggalWaktu(value: Date | string): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(toDate(value));
}

/** Format just the clock time as "14.05". */
export function formatWaktu(value: Date | string): string {
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(toDate(value));
}

/** Format a weekday and day, for example "Sen, 24 Nov". */
export function formatHari(value: Date | string): string {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(toDate(value));
}

/** Today as an ISO date string (YYYY-MM-DD) for API query parameters. */
export function isoToday(): string {
  return toIsoDate(new Date());
}

/** An ISO date string for a date N days before today. */
export function isoDaysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return toIsoDate(date);
}

/** Convert a Date to YYYY-MM-DD using local time, not UTC. */
export function toIsoDate(date: Date): string {
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/**
 * Parse a value the API returned.
 *
 * A bare "YYYY-MM-DD" is parsed by JavaScript as UTC midnight, which in
 * Indonesia (UTC+7) still renders as the correct local day, but the same
 * string in a negative-offset timezone would render as the previous day.
 * Parsing the parts explicitly keeps the day stable wherever this runs.
 */
function toDate(value: Date | string): Date {
  if (value instanceof Date) return value;
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (dateOnly) {
    return new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]));
  }
  return new Date(value);
}

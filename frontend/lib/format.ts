/** Formatting helpers for Indonesian user-facing text. */

const RUPIAH = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/** Format a number as Rupiah, for example 12500 becomes "Rp 12.500". */
export function formatRupiah(value: number): string {
  return RUPIAH.format(value).replace(/ /g, " ");
}

/** Format a date as an Indonesian long date, for example "24 November 2026". */
export function formatTanggal(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

/** Format a date and time, for example "24 November 2026, 14.05". */
export function formatTanggalWaktu(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

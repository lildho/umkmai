/** Indonesian display formatting helpers (PRD NFR-03). */

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/** Formats a number as Rupiah, e.g. 12500 -> "Rp 12.500". */
export function formatRupiah(value: number): string {
  return rupiah.format(value).replace(/ /g, " ");
}

/** Formats a date as an Indonesian long date, e.g. "24 November 2026". */
export function formatTanggal(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

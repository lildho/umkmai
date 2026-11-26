"use client";

import * as React from "react";

/**
 * An illustration for every menu item.
 *
 * Drawn as inline SVG rather than loaded from a photo service, for three
 * reasons that matter for this project specifically:
 *
 * 1. It works with no internet. The demo runs on a laptop in a classroom, and
 *    a stock-photo CDN that fails there leaves the till covered in broken
 *    image icons. Risk R2 already covers one external dependency; this avoids
 *    adding a second.
 * 2. It needs no database column. PRD section 6 defines the products table and
 *    it has no image field, so adding one would change the agreed data model.
 *    Matching on the SKU prefix and the product name keeps the schema intact.
 * 3. It stays on palette. Every illustration is built from the same design
 *    tokens as the rest of the app, so the grid reads as one product rather
 *    than a collage of other people's photographs.
 *
 * Swapping in real photography later means changing only this file: give each
 * product an image URL and render an <img> instead.
 */

type Variant =
  | "kopi"
  | "kopiPanas"
  | "teh"
  | "jus"
  | "air"
  | "nasi"
  | "mie"
  | "ayam"
  | "soto"
  | "gorengan"
  | "roti"
  | "dimsum"
  | "paket";

/** Keyword rules, most specific first: the first match wins. */
const RULES: [RegExp, Variant][] = [
  [/paket|bundel|combo|hemat/i, "paket"],
  [/kopi susu|es kopi|latte|cappuccino|espresso|matcha/i, "kopi"],
  [/kopi|tubruk|americano/i, "kopiPanas"],
  [/teh|tea|thai/i, "teh"],
  [/jus|juice|alpukat|jeruk|smoothie/i, "jus"],
  [/air mineral|mineral|air putih/i, "air"],
  [/nasi|rice/i, "nasi"],
  [/mie|bakmi|ramen|pasta/i, "mie"],
  [/ayam|geprek|rendang|daging|sapi|chicken/i, "ayam"],
  [/soto|bakso|sup|kuah|gado/i, "soto"],
  [/goreng|pisang|tahu|tempe|kentang|risol|keripik/i, "gorengan"],
  [/roti|bakar|croissant|pastry|martabak|donat|kue/i, "roti"],
  [/dimsum|siomay|sushi|pangsit|mentai|set meal/i, "dimsum"],
];

/** Pick an illustration from the product name, falling back to its category. */
export function pickVariant(name: string, category?: string | null): Variant {
  for (const [pattern, variant] of RULES) {
    if (pattern.test(name)) return variant;
  }
  const haystack = category ?? "";
  if (/minuman|drink/i.test(haystack)) return "teh";
  if (/camilan|snack/i.test(haystack)) return "gorengan";
  if (/paket/i.test(haystack)) return "paket";
  return "nasi";
}

/** Two tones per variant, so the grid stays varied but never garish. */
const PALETTE: Record<Variant, [string, string]> = {
  kopi: ["#c8a07a", "#6f4425"],
  kopiPanas: ["#b5835a", "#5b3418"],
  teh: ["#d9a441", "#8a5a1b"],
  jus: ["#9ec97f", "#4d7a33"],
  air: ["#9ecbe6", "#3f7fa3"],
  nasi: ["#efd9a8", "#b3791f"],
  mie: ["#efc168", "#9a5f16"],
  ayam: ["#e09456", "#9c4a1c"],
  soto: ["#eccb77", "#9a6a1e"],
  gorengan: ["#e8b46a", "#a35f1c"],
  roti: ["#e2b184", "#96572a"],
  dimsum: ["#eec9a0", "#a36b36"],
  paket: ["#e4a97f", "#8d4a22"],
};

function Shapes({ variant, light, dark }: { variant: Variant; light: string; dark: string }) {
  switch (variant) {
    case "kopi":
      // Iced coffee: tall glass, milk gradient, straw.
      return (
        <>
          <rect x="30" y="24" width="40" height="58" rx="7" fill={light} opacity="0.95" />
          <rect x="30" y="24" width="40" height="22" rx="7" fill="#fff" opacity="0.75" />
          <rect x="30" y="52" width="40" height="30" rx="7" fill={dark} opacity="0.85" />
          <rect x="54" y="12" width="5" height="26" rx="2.5" fill={dark} transform="rotate(12 56 25)" />
          <ellipse cx="50" cy="24" rx="20" ry="5" fill="#fff" opacity="0.9" />
        </>
      );
    case "kopiPanas":
      // Hot cup with saucer and steam.
      return (
        <>
          <path d="M28 40h38v22a16 16 0 0 1-16 16h-6a16 16 0 0 1-16-16z" fill={light} />
          <path d="M66 46h6a8 8 0 0 1 0 16h-6z" fill="none" stroke={dark} strokeWidth="4" />
          <ellipse cx="47" cy="40" rx="19" ry="5" fill={dark} />
          <rect x="22" y="80" width="52" height="5" rx="2.5" fill={dark} opacity="0.55" />
          <path d="M40 30c0-5 5-5 5-10M52 30c0-5 5-5 5-10" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.8" fill="none" />
        </>
      );
    case "teh":
      return (
        <>
          <path d="M32 28h36l-4 48a8 8 0 0 1-8 7H44a8 8 0 0 1-8-7z" fill={light} />
          <path d="M34 48h32l-2.5 28a8 8 0 0 1-8 7H44.5a8 8 0 0 1-8-7z" fill={dark} opacity="0.75" />
          <ellipse cx="50" cy="28" rx="18" ry="5" fill="#fff" opacity="0.85" />
          <rect x="47" y="14" width="5" height="22" rx="2.5" fill={dark} transform="rotate(-10 49 25)" />
        </>
      );
    case "jus":
      return (
        <>
          <path d="M33 30h34l-5 46a8 8 0 0 1-8 7H46a8 8 0 0 1-8-7z" fill={light} />
          <path d="M35 44h30l-3.5 32a8 8 0 0 1-8 7h-7a8 8 0 0 1-8-7z" fill={dark} opacity="0.7" />
          <ellipse cx="50" cy="30" rx="17" ry="5" fill="#fff" opacity="0.9" />
          <circle cx="66" cy="28" r="8" fill={dark} opacity="0.9" />
          <path d="M66 20v16M58 28h16" stroke={light} strokeWidth="2" />
        </>
      );
    case "air":
      return (
        <>
          <rect x="36" y="22" width="28" height="62" rx="10" fill={light} opacity="0.85" />
          <rect x="36" y="40" width="28" height="44" rx="9" fill={dark} opacity="0.45" />
          <rect x="43" y="12" width="14" height="12" rx="3" fill={dark} />
          <rect x="41" y="48" width="18" height="16" rx="3" fill="#fff" opacity="0.75" />
        </>
      );
    case "nasi":
      return (
        <>
          <ellipse cx="50" cy="66" rx="34" ry="14" fill={dark} opacity="0.85" />
          <path d="M26 64c0-14 11-24 24-24s24 10 24 24z" fill="#fff" opacity="0.95" />
          <circle cx="42" cy="52" r="5" fill={light} />
          <circle cx="58" cy="50" r="6" fill={light} />
          <circle cx="50" cy="58" r="4" fill={light} opacity="0.8" />
        </>
      );
    case "mie":
      return (
        <>
          <ellipse cx="50" cy="64" rx="34" ry="15" fill={dark} opacity="0.85" />
          <path
            d="M28 60c4-14 10-18 22-18s18 4 22 18"
            fill="none"
            stroke="#fff"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M32 64c4-12 9-15 18-15s14 3 18 15"
            fill="none"
            stroke={light}
            strokeWidth="5"
            strokeLinecap="round"
          />
          <rect x="60" y="28" width="4" height="34" rx="2" fill={dark} transform="rotate(18 62 45)" />
        </>
      );
    case "ayam":
      return (
        <>
          <ellipse cx="50" cy="68" rx="34" ry="13" fill={dark} opacity="0.8" />
          <path d="M34 60c0-14 7-24 16-24s16 10 16 24z" fill={light} />
          <path d="M40 60c0-10 4-17 10-17s10 7 10 17z" fill="#fff" opacity="0.5" />
          <rect x="46" y="58" width="8" height="18" rx="4" fill={dark} />
          <circle cx="68" cy="44" r="6" fill={dark} opacity="0.85" />
        </>
      );
    case "soto":
      return (
        <>
          <path d="M22 52h56c0 18-12 30-28 30S22 70 22 52z" fill={light} />
          <path d="M28 56h44c-1 13-9 21-22 21s-21-8-22-21z" fill={dark} opacity="0.7" />
          <ellipse cx="50" cy="52" rx="28" ry="6" fill="#fff" opacity="0.85" />
          <path d="M42 36c0-6 5-6 5-12M55 36c0-6 5-6 5-12" stroke={dark} strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.6" />
        </>
      );
    case "gorengan":
      return (
        <>
          <ellipse cx="50" cy="70" rx="33" ry="11" fill={dark} opacity="0.75" />
          <ellipse cx="40" cy="56" rx="15" ry="11" fill={light} transform="rotate(-18 40 56)" />
          <ellipse cx="60" cy="58" rx="15" ry="11" fill={light} transform="rotate(14 60 58)" />
          <ellipse cx="50" cy="44" rx="14" ry="10" fill={light} opacity="0.95" />
          <circle cx="44" cy="42" r="2" fill={dark} opacity="0.5" />
          <circle cx="56" cy="46" r="2" fill={dark} opacity="0.5" />
        </>
      );
    case "roti":
      return (
        <>
          <path d="M26 46c0-10 10-16 24-16s24 6 24 16v22a8 8 0 0 1-8 8H34a8 8 0 0 1-8-8z" fill={light} />
          <path d="M26 56h48v12a8 8 0 0 1-8 8H34a8 8 0 0 1-8-8z" fill={dark} opacity="0.65" />
          <path d="M36 44c4-4 8-4 12 0s8 4 12 0" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.8" />
        </>
      );
    case "dimsum":
      return (
        <>
          <ellipse cx="50" cy="72" rx="32" ry="10" fill={dark} opacity="0.7" />
          <path d="M34 68V52c0-8 7-14 16-14s16 6 16 14v16z" fill={light} />
          <path d="M34 68h32v4a4 4 0 0 1-4 4H38a4 4 0 0 1-4-4z" fill={dark} opacity="0.8" />
          <circle cx="50" cy="46" r="6" fill={dark} opacity="0.85" />
          <path d="M40 50c2-6 6-9 10-9s8 3 10 9" stroke="#fff" strokeWidth="2.5" fill="none" opacity="0.7" />
        </>
      );
    case "paket":
      return (
        <>
          <rect x="22" y="40" width="34" height="42" rx="6" fill={light} />
          <rect x="22" y="40" width="34" height="12" rx="6" fill={dark} opacity="0.8" />
          <path d="M62 44h18l-3 34a6 6 0 0 1-6 5h-0a6 6 0 0 1-6-5z" fill={dark} opacity="0.8" />
          <ellipse cx="71" cy="44" rx="9" ry="3.5" fill="#fff" opacity="0.9" />
          <path d="M30 60h18M30 68h12" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.75" />
        </>
      );
  }
}

export function FoodImage({
  name,
  category,
  className,
  rounded = "rounded-xl",
}: {
  name: string;
  category?: string | null;
  className?: string;
  rounded?: string;
}) {
  const variant = pickVariant(name, category);
  const [light, dark] = PALETTE[variant];
  const gradientId = React.useId();

  return (
    <div
      className={`relative overflow-hidden ${rounded} ${className ?? ""}`}
      // Decorative: the product name is always written next to it, so a screen
      // reader announcing the picture too would only repeat itself.
      aria-hidden="true"
    >
      <svg viewBox="0 0 100 100" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={light} stopOpacity="0.26" />
            <stop offset="100%" stopColor={dark} stopOpacity="0.16" />
          </linearGradient>
        </defs>
        <rect width="100" height="100" fill={`url(#${gradientId})`} />
        <circle cx="82" cy="20" r="26" fill={light} opacity="0.16" />
        <circle cx="16" cy="86" r="20" fill={dark} opacity="0.12" />
        <Shapes variant={variant} light={light} dark={dark} />
      </svg>
    </div>
  );
}

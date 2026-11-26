"use client";

import * as React from "react";

/**
 * A photograph for every menu item, served from Unsplash.
 *
 * Each product name is matched to a food type by keyword, and each type has
 * four verified photo IDs. Which of the four a product gets is decided by
 * hashing its name, so a given product always shows the same picture while the
 * grid as a whole stays varied.
 *
 * No database column is involved. PRD section 6 defines the products table and
 * it has no image field, so matching on the name keeps the agreed data model
 * intact.
 *
 * Every ID below was fetched from Unsplash search pages and then checked with
 * a request: all 52 returned HTTP 200 and image/jpeg. None is invented.
 *
 * Photos load from images.unsplash.com at render time, which means the grid
 * needs a network. When a photo fails to arrive the tile falls back to a
 * coloured gradient with the product initial, so a classroom with no internet
 * sees a tidy placeholder rather than a row of broken-image icons.
 *
 * Unsplash License: free to use, no permission needed, attribution not
 * required but appreciated. Credited in the README.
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

/** Verified Unsplash photo IDs, four per food type. */
const PHOTOS: Record<Variant, string[]> = {
  kopi: [
    "photo-1461023058943-07fcbe16d735",
    "photo-1771210849472-84a07b2e793a",
    "photo-1761673930163-8d3d6d73cd7a",
    "photo-1517701550927-30cf4ba1dba5",
  ],
  kopiPanas: [
    "photo-1504630083234-14187a9df0f5",
    "photo-1610478506025-8110cc8f1986",
    "photo-1610632380989-680fe40816c6",
    "photo-1497515114629-f71d768fd07c",
  ],
  teh: [
    "photo-1762883469122-c15463bbce28",
    "photo-1499638673689-79a0b5115d87",
    "photo-1499961024600-ad094db305cc",
    "photo-1761361371739-546f12a9cee4",
  ],
  jus: [
    "photo-1689066117649-0ca9762fc92c",
    "photo-1531025503751-fedbb2ad9de5",
    "photo-1740555612192-3e3cf77b5d1f",
    "photo-1650292390827-51240d74eb0a",
  ],
  air: [
    "photo-1616118132534-381148898bb4",
    "photo-1625708458528-802ec79b1ed8",
    "photo-1788375077205-76daee0b1e51",
    "photo-1758409571415-7e37eca95ca5",
  ],
  nasi: [
    "photo-1637759079728-3f900db7a782",
    "photo-1578160112054-954a67602b88",
    "photo-1512058533999-106ee01bf777",
    "photo-1680674774705-90b4904b3a7f",
  ],
  mie: [
    "photo-1585032226651-759b368d7246",
    "photo-1615750856719-9b7f225e9273",
    "photo-1592778024292-d6782d22add7",
    "photo-1716535232835-6d56282dfe8a",
  ],
  ayam: [
    "photo-1638439430466-b2bb7fdc1d67",
    "photo-1766589221324-656419e4c844",
    "photo-1694853651800-3e9b4aa96a42",
    "photo-1569058242253-92a9c755a0ec",
  ],
  soto: [
    "photo-1764015939059-2c5dee249315",
    "photo-1616501268826-ee9731c915d4",
    "photo-1652088079703-38f4a8d6b981",
    "photo-1605909388460-74ec8b204127",
  ],
  gorengan: [
    "photo-1676566399758-51b0d3927d48",
    "photo-1613764816537-a43baeb559c1",
    "photo-1733907502022-3ec7de6dc86e",
    "photo-1733907502035-9631c6410c44",
  ],
  roti: [
    "photo-1623334044303-241021148842",
    "photo-1691480162735-9b91238080f6",
    "photo-1599940778173-e276d4acb2bb",
    "photo-1681218079567-35aef7c8e7e4",
  ],
  dimsum: [
    "photo-1763994679303-fa1f6a7bf687",
    "photo-1779333277496-a5106680169c",
    "photo-1523905330026-b8bd1f5f320e",
    "photo-1769773662105-bf0b664921d6",
  ],
  paket: [
    "photo-1485963631004-f2f00b1d6606",
    "photo-1763683944575-0cf4358bbb50",
    "photo-1567496295302-b8dbcd2913b6",
    "photo-1478145046317-39f10e56b5e9",
  ],
};

/** Tint used by the fallback tile when a photo cannot be fetched. */
const FALLBACK_TINT: Record<Variant, string> = {
  kopi: "from-amber-200 to-amber-700",
  kopiPanas: "from-orange-200 to-amber-800",
  teh: "from-amber-100 to-orange-500",
  jus: "from-lime-200 to-green-600",
  air: "from-sky-100 to-sky-500",
  nasi: "from-amber-100 to-yellow-600",
  mie: "from-yellow-200 to-amber-600",
  ayam: "from-orange-200 to-orange-700",
  soto: "from-yellow-100 to-amber-600",
  gorengan: "from-amber-200 to-orange-600",
  roti: "from-orange-100 to-amber-700",
  dimsum: "from-stone-200 to-amber-600",
  paket: "from-orange-200 to-red-700",
};

/** Pick a food type from the product name, falling back to its category. */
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

/** A stable small hash, so one product always gets the same photo. */
function hash(text: string): number {
  let value = 0;
  for (let index = 0; index < text.length; index += 1) {
    value = (value * 31 + text.charCodeAt(index)) | 0;
  }
  return Math.abs(value);
}

export function foodPhotoUrl(name: string, category: string | null | undefined, width: number) {
  const variant = pickVariant(name, category);
  const list = PHOTOS[variant];
  const id = list[hash(name) % list.length];
  const height = Math.round(width * 0.75);
  return `https://images.unsplash.com/${id}?w=${width}&h=${height}&fit=crop&crop=entropy&q=70&auto=format`;
}

export function FoodImage({
  name,
  category,
  className,
  rounded = "rounded-xl",
  width = 400,
}: {
  name: string;
  category?: string | null;
  className?: string;
  rounded?: string;
  /** Requested pixel width. Keep it close to the rendered size. */
  width?: number;
}) {
  const [failed, setFailed] = React.useState(false);
  const [loaded, setLoaded] = React.useState(false);
  const variant = pickVariant(name, category);
  const src = foodPhotoUrl(name, category, width);

  return (
    <div
      className={`relative overflow-hidden bg-surface-container ${rounded} ${className ?? ""}`}
      // Decorative: the product name always sits next to the picture, so a
      // screen reader announcing it too would only repeat itself.
      aria-hidden="true"
    >
      {failed ? (
        <div
          className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${FALLBACK_TINT[variant]}`}
        >
          <span className="text-[1.5rem] font-bold text-white/90 drop-shadow">
            {name.charAt(0).toUpperCase()}
          </span>
        </div>
      ) : (
        <>
          {/* A tinted block holds the space until the photo paints, so the
              grid never flashes white or shifts as pictures arrive. */}
          {!loaded ? (
            <div
              className={`absolute inset-0 bg-gradient-to-br ${FALLBACK_TINT[variant]} opacity-40`}
            />
          ) : null}
          {/* eslint-disable-next-line @next/next/no-img-element --
              next/image would proxy these through the Next server, which adds
              a hop and needs remotePatterns configured; a plain img keeps the
              fetch going straight to the Unsplash CDN. */}
          <img
            src={src}
            alt=""
            loading="lazy"
            decoding="async"
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
            className={`h-full w-full object-cover transition-opacity duration-500 ease-smooth ${
              loaded ? "opacity-100" : "opacity-0"
            }`}
          />
        </>
      )}
    </div>
  );
}

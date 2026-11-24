"use client";

import * as React from "react";

import { formatHari, formatRupiah } from "@/lib/format";
import type { SalesByPeriodRow } from "@/lib/types";

/**
 * Daily revenue area chart, reproducing the hand-drawn SVG in the Stitch
 * dashboard export: terracotta stroke, a gradient fill fading to nothing,
 * dashed gridlines, a dot per day and a filled dot on the last point.
 *
 * Drawn as inline SVG rather than with a chart library, because the Stitch
 * design is the source of truth for appearance and this matches it exactly
 * without pulling in a dependency.
 *
 * The backend returns only days that had sales, so the series is filled in
 * here: a day with no sales must read as zero, not vanish and make the line
 * jump from one week to the next.
 */

const WIDTH = 700;
const HEIGHT = 200;
const PADDING_TOP = 20;
const PADDING_BOTTOM = 30;

function fillMissingDays(rows: SalesByPeriodRow[], days: number): SalesByPeriodRow[] {
  const byDay = new Map(rows.map((row) => [row.day, row]));
  const filled: SalesByPeriodRow[] = [];
  const today = new Date();
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const date = new Date(today);
    date.setDate(today.getDate() - offset);
    const month = `${date.getMonth() + 1}`.padStart(2, "0");
    const day = `${date.getDate()}`.padStart(2, "0");
    const iso = `${date.getFullYear()}-${month}-${day}`;
    filled.push(byDay.get(iso) ?? { day: iso, revenue: 0, transactions: 0 });
  }
  return filled;
}

/** Round a maximum up to a readable axis top. */
function axisMax(value: number): number {
  if (value <= 0) return 100_000;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  return Math.ceil(value / magnitude) * magnitude;
}

export function SalesChart({ rows, days }: { rows: SalesByPeriodRow[]; days: number }) {
  const [hover, setHover] = React.useState<number | null>(null);
  const series = React.useMemo(() => fillMissingDays(rows, days), [rows, days]);

  const max = axisMax(Math.max(...series.map((row) => row.revenue), 0));
  const usable = HEIGHT - PADDING_TOP - PADDING_BOTTOM;

  const points = series.map((row, index) => {
    const x =
      series.length === 1 ? WIDTH / 2 : 40 + (index * (WIDTH - 60)) / (series.length - 1);
    const y = PADDING_TOP + usable - (row.revenue / max) * usable;
    return { x, y, row };
  });

  const line = points.map((point) => `${point.x},${point.y}`).join(" ");
  const baseline = PADDING_TOP + usable;
  const area = `${points[0]?.x ?? 0},${baseline} ${line} ${points.at(-1)?.x ?? 0},${baseline}`;

  const gridlines = [0, 0.25, 0.5, 0.75, 1].map((fraction) => ({
    y: PADDING_TOP + usable * fraction,
    value: Math.round(max * (1 - fraction)),
  }));

  const active = hover === null ? null : points[hover];
  // Show at most ten date labels, so a 30-day range does not turn to mush.
  const labelStep = Math.max(1, Math.ceil(series.length / 10));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex w-full gap-3">
        <div
          className="numeric flex shrink-0 flex-col justify-between py-[20px] pr-1 text-right text-label-sm text-secondary"
          style={{ height: HEIGHT }}
          aria-hidden="true"
        >
          {gridlines.map((gridline) => (
            <span key={gridline.y}>{formatRupiah(gridline.value)}</span>
          ))}
        </div>

        <div className="relative min-w-0 flex-1">
          <svg
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            preserveAspectRatio="none"
            className="h-[200px] w-full"
            role="img"
            aria-label={`Grafik omzet ${days} hari terakhir`}
          >
            <defs>
              <linearGradient id="revenueFill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="hsl(var(--primary-container))" stopOpacity="0.32" />
                <stop offset="50%" stopColor="hsl(var(--primary-container))" stopOpacity="0.1" />
                <stop offset="100%" stopColor="hsl(var(--primary-container))" stopOpacity="0" />
              </linearGradient>
            </defs>

            {gridlines.map((gridline, index) => (
              <line
                key={gridline.y}
                x1="20"
                x2={WIDTH - 10}
                y1={gridline.y}
                y2={gridline.y}
                stroke="hsl(var(--surface-container))"
                strokeWidth="1"
                strokeDasharray={index === gridlines.length - 1 ? undefined : "3 3"}
              />
            ))}

            <polygon fill="url(#revenueFill)" points={area} />
            <polyline
              fill="none"
              points={line}
              stroke="hsl(var(--primary-container))"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="3"
              vectorEffect="non-scaling-stroke"
            />

            {points.map((point, index) => {
              const last = index === points.length - 1;
              const isActive = hover === index;
              return (
                <circle
                  key={point.row.day}
                  cx={point.x}
                  cy={point.y}
                  r={last || isActive ? 5.5 : 4.5}
                  fill={
                    last || isActive
                      ? "hsl(var(--primary-container))"
                      : "hsl(var(--surface-container-lowest))"
                  }
                  stroke={
                    last || isActive
                      ? "hsl(var(--surface-container-lowest))"
                      : "hsl(var(--primary-container))"
                  }
                  strokeWidth="2.5"
                  vectorEffect="non-scaling-stroke"
                  className="cursor-pointer"
                  onMouseEnter={() => setHover(index)}
                  onMouseLeave={() => setHover(null)}
                />
              );
            })}
          </svg>

          {active ? (
            <div
              className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg bg-inverse-surface px-3 py-2 text-center shadow-md"
              style={{ left: `${(active.x / WIDTH) * 100}%`, top: `${(active.y / HEIGHT) * 100}%` }}
            >
              <p className="text-label-sm text-inverse-onSurface/80">
                {formatHari(active.row.day)}
              </p>
              <p className="numeric text-label-lg text-inverse-onSurface">
                {formatRupiah(active.row.revenue)}
              </p>
              <p className="text-label-sm text-inverse-onSurface/80">
                {active.row.transactions} transaksi
              </p>
            </div>
          ) : null}

          <div className="mt-2 flex justify-between border-t border-surface-container pt-2">
            {series.map((row, index) => (
              <span
                key={row.day}
                className={
                  index % labelStep === 0 || index === series.length - 1
                    ? "flex-1 text-center text-label-sm text-secondary"
                    : "flex-1"
                }
              >
                {index % labelStep === 0 || index === series.length - 1
                  ? formatHari(row.day)
                  : null}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

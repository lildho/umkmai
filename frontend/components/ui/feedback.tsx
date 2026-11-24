import * as React from "react";

import { cn } from "@/lib/utils";

/** Status pill, matching the rounded-full chips used across the Stitch screens. */
const toneClasses = {
  neutral: "bg-surface-container text-surface-onVariant",
  primary: "bg-primary-container/10 text-primary-container",
  success: "bg-success-container text-success-onContainer",
  warning: "bg-tertiary-fixed text-tertiary",
  danger: "bg-destructive-container text-destructive-onContainer",
} as const;

export type Tone = keyof typeof toneClasses;

export function Badge({
  tone = "neutral",
  dot = false,
  className,
  children,
}: {
  tone?: Tone;
  dot?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const dotColour = {
    neutral: "bg-secondary",
    primary: "bg-primary-container",
    success: "bg-success",
    warning: "bg-tertiary",
    danger: "bg-destructive",
  }[tone];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-label-sm font-semibold",
        toneClasses[tone],
        className,
      )}
    >
      {dot ? <span className={cn("h-1.5 w-1.5 rounded-full", dotColour)} /> : null}
      {children}
    </span>
  );
}

/** A short message above a form or list. */
export function Alert({
  tone = "danger",
  className,
  children,
}: {
  tone?: Tone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      role="alert"
      className={cn("rounded-lg px-4 py-3 text-body-md", toneClasses[tone], className)}
    >
      {children}
    </div>
  );
}

/** Placeholder shown while a screen loads (PRD section 9: every screen has one). */
export function LoadingState({ label = "Memuat data..." }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 rounded-xl bg-surface-lowest p-10 text-body-md text-secondary shadow-sm">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-surface-container border-t-primary-container" />
      {label}
    </div>
  );
}

/** Placeholder shown when a list has nothing in it. */
export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl bg-surface-lowest px-6 py-12 text-center shadow-sm">
      <p className="text-headline-sm text-foreground">{title}</p>
      {description ? <p className="max-w-md text-body-md text-secondary">{description}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

/** Placeholder shown when a screen could not load. */
export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl bg-surface-lowest px-6 py-12 text-center shadow-sm">
      <p className="text-headline-sm text-destructive">Gagal memuat data</p>
      <p className="max-w-md text-body-md text-secondary">{message}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="mt-1 rounded-lg bg-surface-container px-4 py-2 text-label-md text-foreground hover:bg-surface-high"
        >
          Coba lagi
        </button>
      ) : null}
    </div>
  );
}

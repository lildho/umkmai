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
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-label-sm font-semibold transition-colors duration-200 ease-smooth",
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
      className={cn(
        "animate-slide-up rounded-lg px-4 py-3 text-body-md",
        toneClasses[tone],
        className,
      )}
    >
      {children}
    </div>
  );
}

/** A single shimmering block, used to build skeletons. */
export function Skeleton({ className }: { className?: string }) {
  return <span className={cn("shimmer block rounded-lg", className)} aria-hidden="true" />;
}

/**
 * Placeholder shown while a screen loads (PRD section 9: every screen has one).
 *
 * A skeleton in the shape of the content beats a spinner: the layout does not
 * jump when the data lands, and the wait reads as shorter because the page is
 * already taking its final form.
 */
export function LoadingState({
  label = "Memuat data...",
  variant = "cards",
}: {
  label?: string;
  variant?: "cards" | "table" | "plain";
}) {
  if (variant === "plain") {
    return (
      <div className="flex animate-fade-in items-center justify-center gap-3 rounded-xl bg-surface-lowest p-10 text-body-md text-secondary shadow-sm">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-surface-container border-t-primary-container" />
        {label}
      </div>
    );
  }

  if (variant === "table") {
    return (
      <div className="animate-fade-in overflow-hidden rounded-xl bg-surface-lowest p-4 shadow-sm">
        <span className="sr-only">{label}</span>
        <Skeleton className="mb-4 h-9 w-full" />
        <div className="flex flex-col gap-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-12 w-full" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in flex flex-col gap-5">
      <span className="sr-only">{label}</span>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-32 w-full rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-72 w-full rounded-xl" />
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
    <div className="flex animate-scale-in flex-col items-center gap-2 rounded-xl bg-surface-lowest px-6 py-12 text-center shadow-sm">
      <p className="text-headline-sm text-foreground">{title}</p>
      {description ? <p className="max-w-md text-body-md text-secondary">{description}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

/** Placeholder shown when a screen could not load. */
export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex animate-scale-in flex-col items-center gap-3 rounded-xl bg-surface-lowest px-6 py-12 text-center shadow-sm">
      <p className="text-headline-sm text-destructive">Gagal memuat data</p>
      <p className="max-w-md text-body-md text-secondary">{message}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="pressable mt-1 rounded-lg bg-surface-container px-4 py-2 text-label-md text-foreground transition-colors hover:bg-surface-high"
        >
          Coba lagi
        </button>
      ) : null}
    </div>
  );
}

import * as React from "react";

import { cn } from "@/lib/utils";

/** Input styling copied from the Stitch forms: inset ring, terracotta focus. */
const inputClasses =
  "h-10 w-full rounded-lg bg-surface-low/40 px-3.5 text-body-md text-foreground placeholder:text-secondary/70 shadow-[inset_0_0_0_1px_hsl(var(--surface-container-highest))] transition-all focus:bg-surface-lowest focus:outline-none focus:shadow-[inset_0_0_0_1.5px_hsl(var(--primary-container)),0_0_0_3px_hsl(var(--primary-container)/0.12)] disabled:opacity-60";

const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input ref={ref} className={cn(inputClasses, className)} {...props} />
  ),
);
Input.displayName = "Input";

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(inputClasses, "h-auto min-h-[84px] py-2.5 leading-relaxed", className)}
    {...props}
  />
));
Textarea.displayName = "Textarea";

const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <div className="relative">
    <select
      ref={ref}
      className={cn(inputClasses, "cursor-pointer appearance-none pr-9", className)}
      {...props}
    >
      {children}
    </select>
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-secondary"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  </div>
));
Select.displayName = "Select";

type LabelProps = React.LabelHTMLAttributes<HTMLLabelElement> & { required?: boolean };

const Label = React.forwardRef<HTMLLabelElement, LabelProps>(
  ({ className, children, required, ...props }, ref) => (
    <label
      ref={ref}
      className={cn("mb-1.5 flex items-center gap-1 text-label-md text-foreground", className)}
      {...props}
    >
      {children}
      {required ? (
        <span aria-hidden="true" className="text-destructive">
          *
        </span>
      ) : null}
    </label>
  ),
);
Label.displayName = "Label";

/** Label, control and optional hint or error, stacked the way Stitch shows them. */
export function Field({
  label,
  required,
  hint,
  error,
  htmlFor,
  children,
  className,
}: {
  label: string;
  required?: boolean;
  hint?: React.ReactNode;
  error?: string | null;
  htmlFor?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col", className)}>
      <Label htmlFor={htmlFor} required={required}>
        {label}
      </Label>
      {children}
      {error ? (
        <p className="mt-1.5 text-body-sm text-destructive">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-body-sm text-secondary">{hint}</p>
      ) : null}
    </div>
  );
}

export { Input, Textarea, Select, Label, inputClasses };

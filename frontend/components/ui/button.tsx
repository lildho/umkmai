import * as React from "react";
import { type VariantProps, cva } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "group/btn relative inline-flex items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-lg font-semibold transition-all duration-200 ease-smooth focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.97] active:duration-75",
  {
    variants: {
      variant: {
        // The Stitch design uses primary-container for filled buttons and the
        // darker primary as the hover state.
        default:
          "bg-primary-container text-primary-foreground shadow-sm hover:bg-primary hover:shadow-lift hover:-translate-y-0.5",
        destructive:
          "bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90 hover:shadow-lift hover:-translate-y-0.5",
        outline:
          "border border-border bg-surface-lowest text-foreground shadow-sm hover:-translate-y-0.5 hover:border-primary-container hover:bg-surface-low hover:text-primary-container hover:shadow-lift",
        secondary: "bg-surface-container text-foreground hover:-translate-y-0.5 hover:bg-surface-high",
        ghost: "text-secondary hover:bg-surface-low hover:text-foreground",
        link: "text-primary-container underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 text-label-lg",
        sm: "h-9 px-3 text-label-md",
        lg: "h-12 px-6 text-label-lg",
        // The POS screen targets tablets, so it needs a touch-friendly size.
        // The Stitch design has no tablet variant, so this is derived; see
        // deviation D2 in docs/ui/coverage.md.
        touch: "h-14 px-6 text-body-lg font-semibold",
        icon: "h-10 w-10",
        iconSm: "h-8 w-8",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = "button", ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  ),
);
Button.displayName = "Button";

export { Button, buttonVariants };

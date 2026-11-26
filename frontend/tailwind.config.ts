import type { Config } from "tailwindcss";

// Scale taken from the Stitch export. See docs/ui/design-tokens.md for the
// source values. Stitch is the source of truth for appearance.
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
          container: "hsl(var(--primary-container))",
          onContainer: "hsl(var(--on-primary-container))",
          fixed: "hsl(var(--primary-fixed))",
          fixedDim: "hsl(var(--primary-fixed-dim))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
          container: "hsl(var(--secondary-container))",
          onContainer: "hsl(var(--on-secondary-container))",
        },
        tertiary: {
          DEFAULT: "hsl(var(--tertiary))",
          foreground: "hsl(var(--tertiary-foreground))",
          container: "hsl(var(--tertiary-container))",
          fixed: "hsl(var(--tertiary-fixed))",
          fixedDim: "hsl(var(--tertiary-fixed-dim))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
          container: "hsl(var(--destructive-container))",
          onContainer: "hsl(var(--on-destructive-container))",
        },
        success: {
          DEFAULT: "hsl(var(--success))",
          foreground: "hsl(var(--success-foreground))",
          container: "hsl(var(--success-container))",
          onContainer: "hsl(var(--on-success-container))",
        },
        warning: {
          DEFAULT: "hsl(var(--warning))",
          foreground: "hsl(var(--warning-foreground))",
          container: "hsl(var(--warning-container))",
        },
        surface: {
          DEFAULT: "hsl(var(--surface))",
          dim: "hsl(var(--surface-dim))",
          lowest: "hsl(var(--surface-container-lowest))",
          low: "hsl(var(--surface-container-low))",
          container: "hsl(var(--surface-container))",
          high: "hsl(var(--surface-container-high))",
          highest: "hsl(var(--surface-container-highest))",
          variant: "hsl(var(--surface-variant))",
          onVariant: "hsl(var(--on-surface-variant))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        inverse: {
          surface: "hsl(var(--inverse-surface))",
          onSurface: "hsl(var(--inverse-on-surface))",
        },
      },
      borderRadius: {
        DEFAULT: "0.25rem",
        lg: "0.5rem",
        xl: "0.75rem",
        full: "9999px",
      },
      spacing: {
        "space-xs": "0.25rem",
        "space-sm": "0.5rem",
        "space-md": "1rem",
        "space-lg": "1.5rem",
        "space-xl": "2rem",
        margin: "1rem",
        "margin-desktop": "2rem",
        gutter: "1.25rem",
        "gutter-desktop": "1.5rem",
        sidebar: "15rem",
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', "system-ui", "sans-serif"],
      },
      // The 13 named type roles from the Stitch config. They differ only in
      // size, line height, letter spacing and weight; the family is shared.
      // The Stitch roles, with the reading sizes raised one step. The export
      // put body text at 14px, which is cramped for the long tables and forms
      // this app is mostly made of, so body and table figures move to 15px and
      // line heights open up. The headline steps are spread further apart so a
      // glance finds the structure of a screen. Named roles and weights are
      // unchanged, so the design intent still holds.
      fontSize: {
        "display-lg": ["34px", { lineHeight: "42px", letterSpacing: "-0.02em", fontWeight: "700" }],
        "display-md": [
          "26px",
          { lineHeight: "34px", letterSpacing: "-0.015em", fontWeight: "700" },
        ],
        "headline-lg": [
          "22px",
          { lineHeight: "30px", letterSpacing: "-0.015em", fontWeight: "700" },
        ],
        "headline-md": ["18px", { lineHeight: "26px", letterSpacing: "-0.01em", fontWeight: "600" }],
        "headline-sm": ["16px", { lineHeight: "24px", fontWeight: "600" }],
        "body-lg": ["16px", { lineHeight: "26px", fontWeight: "400" }],
        "body-md": ["15px", { lineHeight: "24px", fontWeight: "400" }],
        "body-sm": ["13px", { lineHeight: "20px", fontWeight: "400" }],
        "label-lg": ["15px", { lineHeight: "22px", fontWeight: "600" }],
        "label-md": ["13px", { lineHeight: "18px", fontWeight: "600" }],
        "label-sm": ["12px", { lineHeight: "16px", fontWeight: "600", letterSpacing: "0.01em" }],
        "numeric-stat": [
          "30px",
          { lineHeight: "38px", letterSpacing: "-0.02em", fontWeight: "700" },
        ],
        "numeric-table": ["15px", { lineHeight: "22px", fontWeight: "500" }],
      },
      transitionTimingFunction: {
        smooth: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
      // Named animations used across the app. The keyframes themselves live in
      // globals.css so they can also be driven by plain CSS classes.
      animation: {
        "fade-in": "fade-in 200ms cubic-bezier(0.22, 1, 0.36, 1) both",
        "slide-up": "slide-up 320ms cubic-bezier(0.22, 1, 0.36, 1) both",
        "scale-in": "scale-in 200ms cubic-bezier(0.22, 1, 0.36, 1) both",
        "rise-in": "rise-in 320ms cubic-bezier(0.22, 1, 0.36, 1) both",
        pop: "pop 300ms cubic-bezier(0.22, 1, 0.36, 1)",
        "pulse-ring": "pulse-ring 1.8s cubic-bezier(0.22, 1, 0.36, 1) infinite",
      },
      boxShadow: {
        lift: "0 10px 24px -12px hsl(14 48% 40% / 0.28)",
        "lift-lg": "0 18px 40px -16px hsl(14 48% 40% / 0.34)",
      },
    },
  },
  plugins: [],
};

export default config;

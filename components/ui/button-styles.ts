// Button classes, kept in a plain module so server components can use them on links too.
export const BUTTON = {
  primary: "bg-brand text-white hover:opacity-90",
  secondary: "border border-border bg-white text-ink hover:bg-surface",
  danger: "border border-brand/30 bg-brand-soft text-brand hover:opacity-90",
  success: "bg-success text-white hover:opacity-90",
};

export const BUTTON_BASE =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-opacity disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";

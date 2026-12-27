// Button classes, kept in a plain module so server components can use them on links too.
export const BUTTON = {
  // Blue for actions; red only for danger, errors and exits (aike 2026-12-13).
  primary: "border border-transparent bg-action text-white hover:bg-action-hover",
  secondary: "border border-border bg-white text-navy hover:border-navy",
  danger: "border border-brand/30 bg-brand-soft text-brand hover:opacity-90",
  success: "bg-success text-white hover:opacity-90",
};

export const BUTTON_BASE =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md px-4 py-2 text-[13px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy focus-visible:ring-offset-2";

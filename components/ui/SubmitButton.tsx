"use client";

import { useFormStatus } from "react-dom";

export const BUTTON = {
  primary: "bg-brand text-white hover:opacity-90",
  secondary: "border border-border bg-white text-ink hover:bg-surface",
  danger: "border border-brand/30 bg-brand-soft text-brand hover:opacity-90",
  success: "bg-success text-white hover:opacity-90",
};

export const BUTTON_BASE =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-opacity disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";

/**
 * The app's button. Inside a form it disables itself and says "Saving…" while the
 * form is being sent, so a double click can't submit twice. `confirm` asks first,
 * for actions that can't be undone in the app.
 */
export function Button({
  variant = "primary",
  className = "",
  confirm,
  pendingText = "Saving…",
  children,
  disabled,
  onClick,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof BUTTON; confirm?: string; pendingText?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      {...props}
      disabled={disabled || pending}
      aria-disabled={disabled || pending}
      onClick={(event) => {
        if (confirm && !window.confirm(confirm)) {
          event.preventDefault();
          return;
        }
        onClick?.(event);
      }}
      className={`${BUTTON_BASE} ${BUTTON[variant]} ${className}`}
    >
      {pending ? pendingText : children}
    </button>
  );
}

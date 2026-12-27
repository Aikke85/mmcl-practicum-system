"use client";

import { useFormStatus } from "react-dom";

import { BUTTON, BUTTON_BASE } from "@/components/ui/button-styles";

export { BUTTON, BUTTON_BASE };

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

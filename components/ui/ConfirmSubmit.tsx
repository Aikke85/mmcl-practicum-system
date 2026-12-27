"use client";

/**
 * A plain submit button with its own look (no app button styles) that asks `confirm` first when
 * one is given. For small inline actions in server components that delete something, such as
 * removing a step scan, where one misclick would otherwise lose a file.
 */
export function ConfirmSubmit({ confirm, onClick, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { confirm?: string }) {
  return (
    <button
      type="submit"
      {...props}
      onClick={(event) => {
        if (confirm && !window.confirm(confirm)) {
          event.preventDefault();
          return;
        }
        onClick?.(event);
      }}
    />
  );
}

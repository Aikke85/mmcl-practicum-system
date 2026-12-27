import type { z } from "zod";
import { formValues, type FieldErrors, type FormState } from "@/lib/form-state";

/**
 * Checks a form against its schema on the server. Returns the parsed data, or a FormState with
 * one message per field (the first problem found for each) and what the user typed.
 * The browser's own checks are off on these forms (novalidate), so this is the only check.
 */
export function validate<S extends z.ZodTypeAny>(schema: S, form: FormData): { data: z.infer<S>; state?: undefined } | { data?: undefined; state: FormState } {
  const raw: Record<string, unknown> = {};
  for (const [k, v] of form.entries()) {
    if (k.startsWith("$ACTION")) continue;
    raw[k] = typeof v === "string" ? v.trim() : v;
  }
  const result = schema.safeParse(raw);
  if (result.success) return { data: result.data };
  const errors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const key = String(issue.path[0] ?? "_form");
    if (!errors[key]) errors[key] = issue.message;
  }
  const { _form, ...fields } = errors;
  return { state: { errors: fields, message: _form, values: formValues(form) } };
}

/** A FormState for one field's problem found after validation (a business rule). */
export function fieldError(form: FormData, field: string, message: string): FormState {
  return { errors: { [field]: message }, values: formValues(form) };
}

/** A FormState for a problem with the whole form. */
export function formError(form: FormData, message: string): FormState {
  return { message, values: formValues(form) };
}

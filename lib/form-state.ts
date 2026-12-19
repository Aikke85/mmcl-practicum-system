// What a form's server action sends back when it can't save (GOV.UK validation pattern,
// https://design-system.service.gov.uk/patterns/validation/): one message per field, an optional
// message for the whole form, and what the user typed, so nothing has to be typed again.
// Shared by server actions and client forms, so it imports nothing server-only.

export type FieldErrors = Record<string, string>;

export type FormState = {
  /** field name -> message, e.g. { date: "Enter the date" } */
  errors?: FieldErrors;
  /** A problem that isn't about one field, e.g. "That day was already approved". */
  message?: string;
  /** What was sent, so the form can show it again. */
  values?: Record<string, string>;
};

export const EMPTY_FORM: FormState = {};

/** The text values of a form (no files, no framework fields), to send back with errors. */
export function formValues(form: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of form.entries()) if (typeof v === "string" && !k.startsWith("$ACTION")) out[k] = v;
  return out;
}

export function hasErrors(state: FormState | undefined) {
  return Boolean(state && (state.message || (state.errors && Object.keys(state.errors).length)));
}

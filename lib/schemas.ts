// One schema per form, checked on the server (GOV.UK: "always carry out server side validation").
// Messages follow GOV.UK error-message wording: say what to do ("Enter…", "Choose…"), no "please",
// no "valid/invalid". The rules are the same as before the schemas; only where they live changed.
import { z } from "zod";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2}(:\d{2})?$/;
/** Student walk S4: 2026-02-31 passes the pattern but is not a day; say so instead of a database error. */
export const isRealDate = (s: string) => { const d = new Date(`${s}T00:00:00Z`); return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s; };
const blankToUndefined = (v: unknown) => (v === "" || v === null ? undefined : v);

/** Student: one day of the daily time record. Times are the normal way; hours only without times. */
export const dtrSchema = z
  .object({
    date: z.string({ required_error: "Enter the date" }).regex(ISO_DATE, "Enter the date").refine(isRealDate, "Enter a real date, like 2026-12-01"),
    time_in: z.preprocess(blankToUndefined, z.string().regex(TIME, "Enter time in like 08:00").optional()),
    time_out: z.preprocess(blankToUndefined, z.string().regex(TIME, "Enter time out like 17:00").optional()),
    hours: z.preprocess(
      blankToUndefined,
      z.coerce.number({ invalid_type_error: "Hours must be a number, like 7.5" }).gt(0, "Hours must be more than 0").max(24, "Hours must be 24 or less").optional(),
    ),
  })
  .superRefine((v, ctx) => {
    if (v.time_in && !v.time_out) ctx.addIssue({ code: "custom", path: ["time_out"], message: "Enter time out" });
    if (!v.time_in && v.time_out) ctx.addIssue({ code: "custom", path: ["time_in"], message: "Enter time in" });
    if (v.time_in && v.time_out && v.time_out <= v.time_in) {
      ctx.addIssue({ code: "custom", path: ["time_out"], message: "Time out must be later than time in. For a shift past midnight, log each day separately" });
    }
    if (!v.time_in && !v.time_out && v.hours === undefined) ctx.addIssue({ code: "custom", path: ["time_in"], message: "Enter time in and time out" });
  });

/** Student: the week's journal. */
export const journalSchema = z.object({
  week_date: z.string({ required_error: "Enter the week's start date" }).regex(ISO_DATE, "Enter the week's start date").refine(isRealDate, "Enter a real date, like 2026-12-07"),
  content: z.string({ required_error: "Describe the week's work" }).min(20, "Describe the week's work in at least a few sentences (20 characters or more)").max(8000, "The journal must be 8,000 characters or fewer"),
});

/** Student: endorsement request. `company_id` empty means a company typed by hand. */
export const endorsementSchema = z
  .object({
    company_id: z.preprocess(blankToUndefined, z.string().uuid("Choose a company").optional()),
    company_name: z.preprocess(blankToUndefined, z.string().max(200, "The company name must be 200 characters or fewer").optional()),
    company_address: z.preprocess(blankToUndefined, z.string().max(300, "The location must be 300 characters or fewer").optional()),
    recipient_name: z.string({ required_error: "Enter who the letter is addressed to" }).min(1, "Enter who the letter is addressed to").max(150, "The name must be 150 characters or fewer"),
    recipient_position: z.preprocess(blankToUndefined, z.string().max(150).optional()),
    source: z.string().optional(),
    choice: z.string().optional(),
  })
  .superRefine((v, ctx) => {
    if (!v.company_id && v.choice !== "__other") ctx.addIssue({ code: "custom", path: ["choice"], message: "Choose a company" });
    if (v.choice === "__other" && !v.company_name) ctx.addIssue({ code: "custom", path: ["company_name"], message: "Enter the company name" });
    // Every request carries the company's location (aike, 2026-12-13); a partner's is filled in for the student.
    if (!v.company_address) ctx.addIssue({ code: "custom", path: ["company_address"], message: "Enter the company's location" });
  });

/** Company supervisor: approve or reject one day or one journal. A rejection needs a reason (C1). */
const reviewSchema = (max: number) =>
  z
    .object({
      decision: z.enum(["approved", "rejected"], { errorMap: () => ({ message: "Choose approve or reject" }) }),
      reason: z.preprocess(blankToUndefined, z.string().max(max, `The reason must be ${max} characters or fewer`).optional()),
    })
    .superRefine((v, ctx) => {
      if (v.decision === "rejected" && !v.reason) ctx.addIssue({ code: "custom", path: ["reason"], message: "Enter a reason, so the trainee knows what to fix" });
    });
/** A weekly journal's review: the reason field allows 500. */
export const supervisorReviewSchema = reviewSchema(500);
/** One day's review: the form allows 300, so the server does too (HF3, 2026-12-14; CLAUDE.md 16). */
export const supervisorDayReviewSchema = reviewSchema(300);

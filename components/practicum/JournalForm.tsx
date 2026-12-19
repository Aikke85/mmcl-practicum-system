"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Button, Field, Input, Textarea } from "@/components/ui/Form";
import { ErrorSummary, FieldError, fieldProps } from "@/components/ui/ErrorSummary";
import { EMPTY_FORM, type FormState } from "@/lib/form-state";
import { BUTTON, BUTTON_BASE } from "@/components/ui/button-styles";
import { mondayOf } from "@/lib/time";

/** A week that already has a journal: its Monday, when it was sent, whether the adviser's acknowledgement makes it final, and its text. */
export type SentWeek = { week: string; sentOn: string; final: boolean; content: string };

const ID = "journal-form";

/** Student's weekly journal. Server-checked; problems show next to the field, the text is kept. */
export function JournalForm({
  action,
  today,
  weekDefault,
  fixing,
  placed,
  sent,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  today: string;
  weekDefault: string;
  fixing: { id: string; week_date: string; content: string } | null;
  placed: boolean;
  sent: SentWeek[];
}) {
  const [state, formAction] = useActionState(action, EMPTY_FORM);
  const v = state.values;
  // Student review B1 (2026-12-13): the form opens on this week, which may already be sent; sending again
  // replaced the text and restarted both reviews without a word. Now the student is told first.
  const [week, setWeek] = useState<string>(v?.week_date ?? fixing?.week_date ?? weekDefault);
  const sentFor = (w: string) => (!fixing && /^\d{4}-\d{2}-\d{2}$/.test(w) ? sent.find((s) => s.week === mondayOf(w)) : undefined);
  const already = sentFor(week);
  // Function 10 review (aike, 2026-12-13): a week still in review opens with the text already sent, so a
  // small fix doesn't mean retyping the week. Picking another week swaps the text only if the student
  // hasn't typed over it; an acknowledged week stays empty because it can't be changed.
  const prefillFor = (w: string) => {
    const s = sentFor(w);
    return s && !s.final ? s.content : "";
  };
  const [prefilled, setPrefilled] = useState<string>(() => (v?.content !== undefined || fixing ? "" : prefillFor(week)));
  const [text, setText] = useState<string>(() => v?.content ?? fixing?.content ?? prefilled);
  const pickWeek = (w: string) => {
    setWeek(w);
    if (text.trim() === "" || text === prefilled || text === already?.content) {
      const next = prefillFor(w);
      setText(next);
      setPrefilled(next);
    }
  };
  return (
    <form id={ID} action={formAction} noValidate className="space-y-3" key={fixing?.id ?? "new"}>
      <ErrorSummary state={state} formId={ID} />
      <Field label="Week starting (Monday)" error={<FieldError formId={ID} name="week_date" state={state} />}>
        <Input type="date" max={today} defaultValue={v?.week_date ?? fixing?.week_date ?? weekDefault} onChange={(e) => pickWeek(e.target.value)} {...fieldProps(ID, "week_date", state)} />
      </Field>
      <Field label="What you did" hint="Day by day, at least a few sentences." error={<FieldError formId={ID} name="content" state={state} />}>
        <Textarea rows={5} maxLength={8000} placeholder={"Mon: ...\nTue: ..."} value={text} onChange={(e) => setText(e.target.value)} {...fieldProps(ID, "content", state)} />
      </Field>
      {already && (
        <p className="text-sm text-warn" role="status">
          {already.final
            ? `Your adviser already acknowledged the journal for this week, so it can't be changed. Pick another week.`
            : `You sent this week's journal on ${already.sentOn}${text === already.content ? "; its text is above, so change only what you need" : ""}. Sending again replaces it, and your supervisor and adviser review it again.`}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-4">
        <Button
          disabled={!placed || already?.final}
          confirm={already && !already.final ? "Replace the journal you already sent for this week? Your supervisor and adviser will review it again." : undefined}
        >
          {fixing ? "Send again" : "Submit journal"}
        </Button>
        {fixing && (
          // Cancel stops the change: red, like every Cancel (aike, 2026-12-13).
          <Link href="/student/reports" className={`${BUTTON_BASE} ${BUTTON.danger}`}>
            Cancel
          </Link>
        )}
      </div>
      {!placed && <p className="text-xs text-muted">You can submit journals once you are placed with a company.</p>}
    </form>
  );
}

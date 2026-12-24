"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { ChevronDown, X } from "lucide-react";
import { Button, Field, Input } from "@/components/ui/Form";
import { ErrorSummary, FieldError, fieldProps } from "@/components/ui/ErrorSummary";
import { EMPTY_FORM, type FormState } from "@/lib/form-state";

const OTHER = "__other";
const ID = "endorsement-form";
const MAX_SHOWN = 50;

/**
 * Student endorsement request. Uses a single searchable autocomplete input for partner companies
 * (aike, 2026-12-23): typing narrows the list live, and "Other company" opens the manual name
 * field. The company's location is always asked (aike, 2026-12-13), filled in from a partner
 * company's address and still editable.
 */
export function EndorsementForm({
  action,
  companies,
  preselect,
  source,
  disabled,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  companies: { id: string; name: string; location: string; contact_person: string | null; contact_position: string | null }[];
  preselect: string;
  source: string;
  disabled: boolean;
}) {
  const [state, formAction] = useActionState(action, EMPTY_FORM);
  const v = state.values;
  const contactOf = (id: string) => companies.find((c) => c.id === id);

  const initialChoice = v?.choice ?? (companies.some((c) => c.id === preselect) ? preselect : "");
  const [choice, setChoice] = useState(initialChoice);
  const [query, setQuery] = useState(() =>
    initialChoice === OTHER ? "Other company (not on this list)" : contactOf(initialChoice)?.name ?? "",
  );
  const [otherDraft, setOtherDraft] = useState(v?.company_name ?? "");
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);

  const formRef = useRef<HTMLFormElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  const other = choice === OTHER;
  const selectedCompany = contactOf(choice);
  const search = selectedCompany && query === selectedCompany.name ? "" : choice === OTHER && query === "Other company (not on this list)" ? "" : query.trim().toLowerCase();
  const matches = search
    ? companies.filter((c) => c.name.toLowerCase().includes(search) || c.location.toLowerCase().includes(search))
    : companies;
  const shown = matches.slice(0, MAX_SHOWN);
  // Options list: matching partner companies + always "Other company" at the end.
  const optionCount = shown.length + 1;

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  // Student review F6 (2026-12-13): a partner company's contact person (shown on Companies) fills
  // "Address the letter to" and "Their position". A field the student typed into is left alone.
  function fillAddressee(next: string) {
    const form = formRef.current;
    if (!form) return;
    const prev = contactOf(choice);
    const now = contactOf(next);
    for (const [name, key] of [["recipient_name", "contact_person"], ["recipient_position", "contact_position"], ["company_address", "location"]] as const) {
      const input = form.elements.namedItem(name);
      if (!(input instanceof HTMLInputElement)) continue;
      if (!input.value || input.value === (prev?.[key] ?? "")) input.value = now?.[key] ?? "";
    }
  }

  function pickCompany(c: (typeof companies)[number]) {
    fillAddressee(c.id);
    setChoice(c.id);
    setQuery(c.name);
    setOpen(false);
  }

  function pickOther() {
    const typed = query.trim();
    if (typed && typed !== "Other company (not on this list)" && !selectedCompany) {
      setOtherDraft(typed);
    }
    fillAddressee(OTHER);
    setChoice(OTHER);
    setQuery("Other company (not on this list)");
    setOpen(false);
  }

  function clearChoice() {
    fillAddressee("");
    setChoice("");
    setQuery("");
    setActiveIdx(0);
    setOpen(true);
    boxRef.current?.querySelector<HTMLInputElement>('input[role="combobox"]')?.focus();
  }

  const choiceField = fieldProps(ID, "choice", state);

  return (
    <form ref={formRef} id={ID} action={formAction} noValidate className="grid gap-4 md:grid-cols-2">
      <div className="md:col-span-2">
        <ErrorSummary state={state} formId={ID} />
      </div>
      {/* PRE-14: a disabled fieldset greys out every field, not only the button. display: contents keeps the grid. */}
      <fieldset disabled={disabled} className="contents">
        <input type="hidden" name="source" value={source} />
        <input type="hidden" name="company_id" value={other ? "" : choice} />
        <input type="hidden" name="choice" value={choice} />
        <div className="md:col-span-2" ref={boxRef}>
          <Field label="Company" error={<FieldError formId={ID} name="choice" state={state} />}>
            <div className="relative">
              <Input
                id={choiceField.id}
                aria-invalid={choiceField["aria-invalid"]}
                aria-describedby={choiceField["aria-describedby"]}
                role="combobox"
                aria-expanded={open}
                aria-controls="company-options"
                aria-autocomplete="list"
                autoComplete="off"
                placeholder="Type to search partner companies..."
                value={query}
                className="pr-16"
                onFocus={() => {
                  setOpen(true);
                  setActiveIdx(0);
                }}
                onChange={(e) => {
                  const next = e.target.value;
                  setQuery(next);
                  if (choice) {
                    fillAddressee("");
                    setChoice("");
                  }
                  setActiveIdx(0);
                  setOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    setOpen(false);
                  } else if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setOpen(true);
                    setActiveIdx((i) => (i + 1) % optionCount);
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setOpen(true);
                    setActiveIdx((i) => (i - 1 + optionCount) % optionCount);
                  } else if (e.key === "Enter" && open) {
                    e.preventDefault();
                    if (activeIdx < shown.length) pickCompany(shown[activeIdx]);
                    else pickOther();
                  }
                }}
              />
              <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
                {query && !disabled && (
                  <button
                    type="button"
                    onClick={clearChoice}
                    aria-label="Clear company"
                    className="flex h-7 w-7 items-center justify-center rounded text-muted hover:bg-surface hover:text-ink"
                  >
                    <X size={15} />
                  </button>
                )}
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label={open ? "Close company list" : "Open company list"}
                  onClick={() => setOpen((o) => !o)}
                  className="flex h-7 w-7 items-center justify-center rounded text-muted hover:bg-surface hover:text-ink"
                >
                  <ChevronDown size={16} className={`transition-transform ${open ? "rotate-180" : ""}`} />
                </button>
              </div>
              {open && !disabled && (
                <ul
                  id="company-options"
                  role="listbox"
                  aria-label="Partner companies"
                  className="absolute z-30 mt-1 max-h-64 w-full overflow-y-auto rounded-md border border-border bg-white py-1 shadow-lg"
                >
                  {shown.length === 0 ? (
                    <li className="px-3 py-2 text-xs text-muted">No partner companies match &ldquo;{query.trim()}&rdquo;.</li>
                  ) : (
                    shown.map((c, idx) => (
                      <li
                        key={c.id}
                        role="option"
                        aria-selected={choice === c.id}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          pickCompany(c);
                        }}
                        onMouseEnter={() => setActiveIdx(idx)}
                        className={`cursor-pointer px-3 py-2 text-sm ${
                          idx === activeIdx ? "bg-navy-soft text-navy" : "text-ink hover:bg-surface"
                        } ${choice === c.id ? "font-semibold" : ""}`}
                      >
                        <span className="block">{c.name}</span>
                        {c.location && <span className="block text-xs text-muted">{c.location}</span>}
                      </li>
                    ))
                  )}
                  {matches.length > MAX_SHOWN && (
                    <li className="border-t border-border px-3 py-1.5 text-xs text-muted">
                      Showing {MAX_SHOWN} of {matches.length} companies. Type more to narrow the list.
                    </li>
                  )}
                  <li
                    role="option"
                    aria-selected={other}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      pickOther();
                    }}
                    onMouseEnter={() => setActiveIdx(shown.length)}
                    className={`cursor-pointer border-t border-border px-3 py-2 text-sm font-medium ${
                      activeIdx === shown.length ? "bg-navy-soft text-navy" : "text-action hover:bg-surface"
                    }`}
                  >
                    Other company (not on this list)
                  </li>
                </ul>
              )}
            </div>
          </Field>
        </div>
        {other && (
          <Field label="Company name" error={<FieldError formId={ID} name="company_name" state={state} />}>
            <Input maxLength={200} key={otherDraft} defaultValue={v?.company_name ?? otherDraft} {...fieldProps(ID, "company_name", state)} />
          </Field>
        )}
        <div className={other ? "" : "md:col-span-2"}>
          <Field label="Company location" error={<FieldError formId={ID} name="company_address" state={state} />}>
            <Input maxLength={300} placeholder="Street, city" defaultValue={v?.company_address ?? (contactOf(choice)?.location || undefined)} {...fieldProps(ID, "company_address", state)} />
          </Field>
        </div>
        <Field label="Address the letter to" error={<FieldError formId={ID} name="recipient_name" state={state} />}>
          <Input maxLength={150} placeholder="Full name" defaultValue={v?.recipient_name ?? contactOf(choice)?.contact_person ?? undefined} {...fieldProps(ID, "recipient_name", state)} />
        </Field>
        <Field label="Their position">
          <Input name="recipient_position" maxLength={150} placeholder="e.g. HR Manager" defaultValue={v?.recipient_position ?? contactOf(choice)?.contact_position ?? undefined} />
        </Field>
        <div>
          <Button disabled={disabled}>Send request</Button>
        </div>
      </fieldset>
    </form>
  );
}

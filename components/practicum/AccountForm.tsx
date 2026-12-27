"use client";

import { useState } from "react";
import { Button, Field, Input, Select } from "@/components/ui/Form";
import { KeepDraft } from "@/components/ui/KeepDraft";
import { ROLE_LABEL } from "@/lib/constants";
import type { Role } from "@/lib/types";

type Option = { id: string; label: string };

/** Which extra fields each role needs. Name, email and temporary password are always shown. */
const FIELDS: Record<Role, { program?: boolean; student?: boolean; adviser?: boolean; company?: boolean }> = {
  student: { program: true, student: true },
  faculty: { program: true, adviser: true },
  coordinator: { program: true },
  hte: { company: true },
  ospge: {},
  admin: {},
};

const ROLE_HINT: Record<Role, string> = {
  student: "A student taking the practicum in this program.",
  faculty: "A faculty member who supervises interns in this program.",
  coordinator: "Runs the practicum for one program.",
  hte: "The intern's supervisor at a partner company.",
  ospge: "Office for Strategic Partnerships and Global Engagement: partner companies, Memoranda of Agreement and postings.",
  admin: "Full access to every program and the school-wide settings.",
};

/**
 * "Create an account" form that only shows the fields the chosen role needs, so a
 * coordinator is never asked for a company when creating a student, and so on.
 * Fields that are hidden are not rendered, so nothing stale is sent. The server action
 * (createAccount) still checks every rule, including which roles this user may create.
 */
export function AccountForm({
  action,
  roles,
  programs,
  companies,
  sections,
  fixedProgram,
  passwords,
}: {
  action: (form: FormData) => Promise<void>;
  roles: Role[];
  programs: Option[];
  companies: Option[];
  /** The current term's sections in scope (DUR-2). */
  sections: Option[];
  /** A coordinator's own program, shown instead of a picker. */
  fixedProgram: string | null;
  /** Off when LOGIN_MODE is "microsoft": no passwords are set by staff. */
  passwords: boolean;
}) {
  const [role, setRole] = useState<Role>(roles[0]);
  const show = FIELDS[role];

  return (
    <form action={action} className="grid items-start gap-3 sm:grid-cols-2 lg:grid-cols-4 [&_input]:h-10 [&_select]:h-10">
      <KeepDraft id="account" />
      <div>
        <Field label="Role">
          <Select name="role" value={role} onChange={(e) => setRole(e.target.value as Role)}>
            {roles.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABEL[r]}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="Full name">
        <Input name="full_name" required maxLength={150} />
      </Field>
      <Field label="Email (login)">
        <Input type="email" name="email" required maxLength={200} />
      </Field>
      {passwords && (
      <Field label="Temporary password (optional)">
        <Input name="password" minLength={8} maxLength={72} />
      </Field>
      )}

      {show.program && (
        <Field label="Program">
          {fixedProgram ? (
            <Input value={fixedProgram} disabled />
          ) : (
            <Select name="program_id" required defaultValue="">
              <option value="">Choose a program</option>
              {programs.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </Select>
          )}
        </Field>
      )}

      {show.student && (
        <>
          <Field label="Student number">
            <Input name="student_no" required maxLength={40} />
          </Field>
          <Field label="Section / year level">
            <div className="flex gap-2">
              <Select aria-label="Section" name="section_id" defaultValue="">
                <option value="">No section</option>
                {sections.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </Select>
              <Input aria-label="Year level" type="number" name="year_level" min={1} max={6} placeholder="Year" className="w-20" />
            </div>
          </Field>
        </>
      )}

      {show.adviser && (
        <Field label="Maximum advisees">
          <Input type="number" name="max_load" min={1} max={50} placeholder="5" />
        </Field>
      )}

      {show.company && (
        <>
          <Field label="Company">
            <Select name="company_id" required defaultValue="">
              <option value="">Choose a company</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Position">
            <Input name="position" maxLength={100} placeholder="e.g. IT Manager" />
          </Field>
        </>
      )}

      {/* Hints sit in one line under the fields so every input lines up. */}
      <ul className="space-y-1 text-[13px] text-muted sm:col-span-2 lg:col-span-4">
        {ROLE_HINT[role] && <li>{ROLE_HINT[role]}</li>}
        {passwords && <li>Temporary password: leave it empty. School users sign in with their MCL Microsoft account, and company supervisors with an activation code you issue from the list. A password is only for test accounts.</li>}
        {show.student && !sections.length && <li>No sections this term yet: add them on the Sections page.</li>}
        {show.adviser && <li>Maximum advisees: default 5 (2016 IRR, unconfirmed).</li>}
      </ul>

      <div className="sm:col-span-2 lg:col-span-4">
        <Button>Create {ROLE_LABEL[role]} account</Button>
      </div>
    </form>
  );
}

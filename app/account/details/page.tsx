import css from "@/app/login/login.module.css";
import { LoginShell } from "@/app/login/LoginShell";
import { requireRole } from "@/lib/auth";
import { listPrograms } from "@/lib/db";
import { getCurrentTerm } from "@/lib/practicum";
import { confirmDetails, reportDetailsProblem } from "@/app/account/actions";

export const dynamic = "force-dynamic";

/** A student's first sign-in: the official details from the practicum list, read-only. */
export default async function CheckDetailsPage(props: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await props.searchParams;
  const me = await requireRole("student");
  const [programs, term] = await Promise.all([listPrograms(), getCurrentTerm()]);
  const program = programs.find((p) => p.id === me.program_id);

  return (
    <LoginShell>
      <h2 className={css.title}>Check your details</h2>
      <p className={css.intro}>These come from your coordinator&apos;s practicum list. You can&apos;t change them here.</p>
      {error && (
        <p role="alert" className={css.error}>
          {error}
        </p>
      )}
      <dl className={css.facts}>
        <dt>Name</dt>
        <dd>{me.full_name}</dd>
        <dt>Student number</dt>
        <dd>{me.student_no ?? "Not set"}</dd>
        <dt>School email</dt>
        <dd>{me.email}</dd>
        <dt>Program</dt>
        <dd>{program ? `${program.code} · ${program.name}` : "Not set"}</dd>
        <dt>Year level</dt>
        <dd>{me.year_level ?? "Not set"}</dd>
        {me.section && (
          <>
            <dt>Section</dt>
            <dd>{me.section}</dd>
          </>
        )}
        {term && (
          <>
            <dt>Term</dt>
            <dd>{term.name}</dd>
          </>
        )}
      </dl>
      <form action={confirmDetails} className={css.form}>
        <button type="submit" className={css.button}>
          CONFIRM
        </button>
      </form>
      <details className={css.secondary}>
        <summary className={css.textLink} style={{ cursor: "pointer" }}>
          Something is wrong
        </summary>
        <form action={reportDetailsProblem} className={css.form} style={{ marginTop: 12 }}>
          <label htmlFor="message" className={css.label}>
            What should be corrected?
          </label>
          <textarea id="message" name="message" required minLength={3} maxLength={1000} rows={3} className={css.input} style={{ paddingLeft: 14, height: "auto", paddingTop: 10 }} />
          <button type="submit" className={css.button}>
            SEND TO MY COORDINATOR AND CONTINUE
          </button>
        </form>
      </details>
    </LoginShell>
  );
}

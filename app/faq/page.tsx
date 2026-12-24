import { Card } from "@/components/ui/Card";
import { requireRole } from "@/lib/auth";
import type { Role } from "@/lib/types";

// Static help about using the system. It describes what the screens do, not
// institutional practicum rules: hours, required documents and deadlines are
// set by each program and shown where they apply.
const SECTIONS: { title: string; roles: Role[]; items: [string, string][] }[] = [
  {
    title: "Students",
    roles: ["student", "coordinator", "admin"],
    items: [
      [
        "How do I log my time?",
        "Open Time & Journal, enter the date with your time in and time out (or the hours), and save. Your company supervisor approves or rejects each day. Approved days are locked; a rejected day can be corrected and saved again.",
      ],
      [
        "Why was a time record or journal rejected?",
        "The supervisor may add a reason. It appears next to the entry on Time & Journal, and you also get a notification.",
      ],
      [
        "How many hours do I need?",
        "Your required hours are set for your program or placement by your coordinator and are shown on Home and on Time & Journal. If it says the requirement is not set, ask your coordinator.",
      ],
      [
        "How do company matches work?",
        "Take the Skill Assessment. Companies and internship postings then show how your results compare with the skills they list. It is decision support only; the company decides whether to accept you.",
      ],
      [
        "Where do I find internship postings?",
        "On Companies, under Internship postings. Search by city, company name or skill, filter by allowance and work setup, then use Ask for a letter to request an endorsement for the company.",
      ],
      ["Where are announcements?", "Under the bell at the top of every page. Open it and choose See all updates for the full list."],
    ],
  },
  {
    title: "Company supervisors",
    roles: ["hte", "coordinator", "admin"],
    items: [
      [
        "How do I review time records and journals?",
        "Open a trainee from My Trainees. Approve or reject each day or journal, with an optional reason, or approve all pending days at once. You can undo a decision until the adviser acknowledges the journal.",
      ],
      [
        "How do I record lateness or an absence?",
        "On the trainee's page, use the attendance summary form. Mark a logged day as late, or record an absence. An absence always counts as 0 hours, whether or not the trainee logged that day.",
      ],
      ["Where do I submit the performance evaluation?", "At the bottom of the trainee's page. You can update it later."],
    ],
  },
  {
    title: "Practicum advisers",
    roles: ["faculty", "coordinator", "admin"],
    items: [
      ["How do I log a company visit?", "Open a student from My Students and use Log a visit under Company visits. You can attach proof of the visit."],
      ["How do I send an announcement to my advisees?", "Use Announcements. It goes to every student assigned to you this term."],
    ],
  },
  {
    title: "Coordinators and administrators",
    roles: ["coordinator", "admin"],
    items: [
      [
        "Where are the reports?",
        "SIP Report has the term's student list. Reports has Feedback on HTE, Practicum summary, Adviser's summary of visits and the honoraria visit list. Each can be downloaded as CSV.",
      ],
      [
        "Who manages the Memoranda of Agreement (MOA)?",
        "OSPGE staff (the Office for Strategic Partnerships and Global Engagement) record agreements, renewals and expiry dates on the Memorandum of Agreement page, and manage partner companies and postings. Coordinators see a company's agreement status on endorsement requests and when placing a student.",
      ],
      ["Who can post internships?", "OSPGE staff post internships for any or all programs. Ask them to add a company or an opening for your students."],
    ],
  },
  {
    title: "Everyone",
    roles: ["student", "faculty", "hte", "coordinator", "admin", "ospge"],
    items: [
      ["I can't sign in or my account is wrong.", "Contact your practicum coordinator or the administrator. They manage accounts."],
      ["Where are practicum policies and deadlines?", "Ask your coordinator. This system does not replace the official guidelines of your program."],
    ],
  },
];

// Each person sees the questions for their own role; staff see every section.
export default async function FaqPage() {
  const me = await requireRole("student", "faculty", "coordinator", "hte", "admin", "ospge");
  return (
    <>
      {SECTIONS.filter((s) => s.roles.includes(me.role)).map((s) => (
        <Card key={s.title} title={s.title}>
          <div className="divide-y divide-border">
            {s.items.map(([q, a]) => (
              <details key={q} className="group py-3">
                <summary className="cursor-pointer list-none text-sm font-medium text-ink">
                  <span className="mr-2 inline-block text-action transition-transform group-open:rotate-90">›</span>
                  {q}
                </summary>
                <p className="mt-2 pl-5 text-sm text-muted">{a}</p>
              </details>
            ))}
          </div>
        </Card>
      ))}
    </>
  );
}

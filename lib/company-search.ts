// Search on the student's Companies page (PRE-5, and by location PRE-10, aike 2026-12-07).
// One query narrows the company list, the postings and the map together.
// Plain functions with no imports, so the unit tests can load them directly.

type SearchCompany = { id: string; name: string; industry: string | null; city: string | null; address: string | null; description: string | null };
type SearchPosting = { company_id: string; title: string; description: string | null; skill_tags: string[] };

const norm = (q: string) => q.trim().toLowerCase();
const hit = (q: string, values: (string | null | undefined)[]) => values.some((v) => (v ?? "").toLowerCase().includes(q));

/** The company's name, industry, description, city or address contains the query. */
export function companyMatches(company: SearchCompany, query: string): boolean {
  const q = norm(query);
  return !q || hit(q, [company.name, company.industry, company.description, company.city, company.address]);
}

/** The posting's title, description or skills contain the query, or its company matches it. */
export function postingMatches(posting: SearchPosting, company: SearchCompany, query: string): boolean {
  const q = norm(query);
  return !q || hit(q, [posting.title, posting.description, ...posting.skill_tags]) || companyMatches(company, q);
}

/** Companies that match the query themselves, or that have a matching posting. Keeps the input order. */
export function searchCompanies<C extends SearchCompany>(companies: C[], postings: SearchPosting[], query: string): C[] {
  const q = norm(query);
  if (!q) return companies;
  const byPosting = new Set(postings.filter((p) => hit(q, [p.title, p.description, ...p.skill_tags])).map((p) => p.company_id));
  return companies.filter((c) => byPosting.has(c.id) || companyMatches(c, q));
}

/**
 * PRE-12 filter: does the posting's allowance text say the company gives one? The OSPGE writes it in
 * its own words, so "None", "No", "N/A", "0", "Wala" or "Unpaid" (or blank) count as no allowance.
 */
export function givesAllowance(allowance: string | null | undefined): boolean {
  const a = (allowance ?? "").trim();
  return !!a && !/^(none|no\b|n\/?a\b|0+(\.0+)?$|wala|unpaid)/i.test(a);
}

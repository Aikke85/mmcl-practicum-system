import { Card } from "@/components/ui/Card";
import { Table, Td } from "@/components/ui/Form";
import { CompanyListUpload } from "@/components/practicum/CompanyListUpload";
import { requireMoaStaff } from "@/lib/auth";

export const dynamic = "force-dynamic";

const COLUMNS = [
  ["company_name", "Yes", "Up to 200 characters. Capital letters and extra spaces do not matter when matching recorded companies."],
  ["nature_of_engagement", "Yes", "For example: Internship, or Internship, Research. Only partners with Internship are added."],
  ["moa_expiry_date", "Yes", "Like 2027-03-14, or Upon termination when it has no expiry date."],
  ["industry, address, city, description", "No", "Shown with the company."],
  ["latitude, longitude", "No", "Both or neither. Without them the company is not on the map."],
  ["contact_person, contact_position, contact_email, contact_number", "No", "The company's contact details."],
  ["slots", "No", "A whole number, 0 or more."],
  ["skills", "No", "Separated by commas, for example: web, sql."],
];

/** OSPGE: partner companies and their MOA expiry dates from one CSV file, with a preview before saving (DUR-14). */
export default async function CompanyListPage() {
  await requireMoaStaff();
  return (
    <>
      <Card title="Upload a list of partner companies">
        <p className="mb-3 text-sm text-muted">
          One file adds the companies and their Memoranda of Agreement. Uploading the same list again never makes duplicates, never removes a company, and a blank cell never erases what is recorded. Students
          see a company only while its agreement is active.{" "}
          <a href="/coordinator/companies/template" className="font-semibold text-action underline" download>
            Download the template
          </a>
          .
        </p>
        <CompanyListUpload />
      </Card>
      <Card title="Columns in the file">
        <Table head={["Column", "Required", "What to write"]}>
          {COLUMNS.map(([name, required, what]) => (
            <tr key={name}>
              <Td className="font-medium text-ink">{name}</Td>
              <Td>{required}</Td>
              <Td>{what}</Td>
            </tr>
          ))}
        </Table>
        <p className="mt-3 text-xs text-muted">
          In Excel, save the file as &quot;CSV UTF-8&quot;. Excel may rewrite the dates when it opens a CSV; format that column as yyyy-mm-dd before saving.
        </p>
      </Card>
    </>
  );
}

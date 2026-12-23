import { getAdmin } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { listVolunteersForExport, parseFilters } from "@/lib/queries/admin";

/**
 * Filtered volunteers CSV (ported from unified-civic-operations-system.zip,
 * moved server-side). RBAC matches the directory page: president/coordinator
 * only — the media role (can("volunteers") === false) can never download
 * phone numbers. UTF-8 BOM so Arabic names/communes open cleanly in Excel.
 */
export async function GET(request: Request) {
  const admin = await getAdmin();
  if (!admin) return Response.json({ error: "unauthorized" }, { status: 401 });
  if (!can(admin.role, "volunteers")) return Response.json({ error: "forbidden" }, { status: 403 });

  const filters = parseFilters(Object.fromEntries(new URL(request.url).searchParams));
  const rows = await listVolunteersForExport(filters);

  // Neutralise spreadsheet formula injection (= + - @ \t \r) and keep values
  // like +213... as literal text in Excel (a leading tab inside the quoted
  // cell forces text mode without changing the visible value).
  const cell = (value: unknown) => {
    let s = String(value ?? "");
    if (/^[=+\-@\t\r]/.test(s)) s = `\t${s}`;
    return `"${s.replace(/"/g, '""').replace(/\r?\n/g, " ")}"`;
  };
  const header = [
    "member_code",
    "full_name",
    "phone",
    "status",
    "wilaya",
    "commune",
    "academic_or_job",
    "skills",
    "availability",
    "blood_group",
    "total_hours",
    "last_contact_at",
    "last_outcome",
  ];
  const lines = rows.map((v) =>
    [
      v.memberCode,
      v.fullName,
      v.phone,
      v.status,
      v.wilaya,
      v.commune,
      v.job ?? "",
      v.skills.join(" | "),
      v.availability.join(" | "),
      v.bloodGroup ?? "",
      v.totalHours,
      v.lastContactAt ? v.lastContactAt.toISOString() : "",
      v.lastOutcome ?? "",
    ]
      .map(cell)
      .join(","),
  );

  const csv = `\uFEFF${[header.map(cell).join(","), ...lines].join("\r\n")}\r\n`;
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="volunteers.csv"',
      "Cache-Control": "no-store",
    },
  });
}

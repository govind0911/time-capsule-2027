import { requireAdmin } from "../../../lib/auth/admin";

function csvCell(value: unknown) {
  let text = String(value ?? "");
  if (/^[=+@-]/.test(text) || text.startsWith("\t") || text.startsWith("\r")) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}

export async function GET() {
  const db = await requireAdmin();
  const rows: { email: string; full_name: string | null; created_at: string }[] = [];
  const pageSize = 500;

  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await db.from("profiles")
      .select("email,full_name,created_at")
      .order("created_at", { ascending: false })
      .range(offset, offset + pageSize - 1);
    if (error) return new Response("Could not export contacts.", { status: 500 });
    rows.push(...(data ?? []));
    if (!data || data.length < pageSize) break;
  }

  const lines = [
    ["email", "name", "joined_at"].map(csvCell).join(","),
    ...rows.map((row) => [row.email, row.full_name, row.created_at].map(csvCell).join(",")),
  ];
  return new Response("\uFEFF" + lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="time-capsule-contacts.csv"',
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

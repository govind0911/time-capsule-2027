import { revalidatePath } from "next/cache";
import SubmitButton from "../../components/ui/SubmitButton";
import { requireAdmin } from "../../lib/auth/admin";

export const metadata = { title: "Admin · 2027 Time Capsule" };

async function retry(form: FormData) {
  "use server";
  const db = await requireAdmin();
  const { error } = await db.from("delivery_jobs").update({ status: "pending", attempts: 0, last_error: null })
    .eq("id", String(form.get("id"))).in("status", ["failed", "processing"]);
  if (error) throw new Error("Could not retry that delivery");
  revalidatePath("/admin");
}

export default async function Admin() {
  const db = await requireAdmin();
  const count = (table: string) => db.from(table).select("id", { count: "exact", head: true });
  const [people, capsules, sealed, jobs] = await Promise.all([
    count("profiles"), count("capsules"), count("capsules").neq("status", "draft"),
    db.from("delivery_jobs").select("id,recipient_email,scheduled_at,status,attempts,last_error").order("status").order("scheduled_at").limit(100),
  ]);
  if (people.error || capsules.error || sealed.error || jobs.error) throw new Error("Could not load the admin page");
  return (
    <main className="mx-auto max-w-2xl px-5 py-8">
      <h1 className="paper w-fit px-5 py-3 font-head text-4xl font-semibold">Admin</h1>
      <p className="paper my-4 p-4">{people.count} people, {capsules.count} capsules, {sealed.count} sealed</p>
      <ul className="flex flex-col gap-3">
        {jobs.data.map((job) => (
          <li key={job.id} className="paper break-words p-4">
            <b>{job.recipient_email}</b>
            <p>{job.status}, due {new Date(job.scheduled_at).toLocaleString("en-GB", { timeZone: "UTC" })} UTC, attempts: {job.attempts}</p>
            {job.last_error && <p className="text-clay">{job.last_error}</p>}
            {(job.status === "failed" || job.status === "processing") && (
              <form action={retry}><input type="hidden" name="id" value={job.id} /><SubmitButton busy="Retrying…">Retry</SubmitButton></form>
            )}
          </li>
        ))}
      </ul>
      {jobs.data.length === 0 && <p className="paper p-4">No deliveries yet.</p>}
    </main>
  );
}

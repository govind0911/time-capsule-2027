import Link from "next/link";
import Link from "next/link";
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
  const [people, capsules, sealed, jobs, contacts] = await Promise.all([
    count("profiles"),
    count("capsules"),
    count("capsules").neq("status", "draft"),
    db.from("delivery_jobs").select("id,recipient_email,scheduled_at,status,attempts,last_error").order("status").order("scheduled_at").limit(100),
    db.from("profiles").select("id,email,full_name,created_at").order("created_at", { ascending: false }).limit(100),
  ]);
  if (people.error || capsules.error || sealed.error || jobs.error || contacts.error) throw new Error("Could not load the admin page");

  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="paper w-fit px-5 py-3 font-head text-4xl font-semibold">Admin desk</h1>
        <Link href="/" className="paper px-4 py-2 text-sm underline">Back to website</Link>
      </header>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3" aria-label="Website statistics">
        <div className="paper p-4"><p className="text-sm">Registered people</p><p className="font-head text-3xl font-semibold">{people.count ?? 0}</p></div>
        <div className="paper p-4"><p className="text-sm">Capsules</p><p className="font-head text-3xl font-semibold">{capsules.count ?? 0}</p></div>
        <div className="paper p-4"><p className="text-sm">Sealed capsules</p><p className="font-head text-3xl font-semibold">{sealed.count ?? 0}</p></div>
      </section>

      <section className="paper min-w-0 space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="font-head text-2xl font-semibold">People and email addresses</h2><p className="text-sm">Showing the latest {contacts.data.length} accounts.</p></div>
          <a href="/admin/contacts.csv" className="btn shrink-0 text-sm">Export all emails (CSV)</a>
        </div>
        <p className="text-sm text-clay">Use these addresses only for expected Time Capsule service messages, support and delivery updates. Do not use them for unrelated marketing without consent.</p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[34rem] text-left text-sm">
            <thead><tr className="border-b border-gold/40"><th className="p-2">Name</th><th className="p-2">Email</th><th className="p-2">Joined</th></tr></thead>
            <tbody>
              {contacts.data.map((person) => (
                <tr key={person.id} className="border-b border-gold/20">
                  <td className="break-words p-2">{person.full_name || "—"}</td>
                  <td className="break-all p-2"><a className="underline" href={`mailto:${person.email}`}>{person.email}</a></td>
                  <td className="whitespace-nowrap p-2">{new Date(person.created_at).toLocaleDateString("en-GB")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {contacts.data.length === 0 && <p className="text-sm">No registered accounts yet.</p>}
      </section>

      <section className="paper space-y-3 p-4 sm:p-5">
        <h2 className="font-head text-2xl font-semibold">Email delivery queue</h2>
        {jobs.data.length ? jobs.data.map((job) => (
          <article key={job.id} className="min-w-0 border-b border-gold/25 py-3 last:border-0">
            <p className="break-all font-semibold">{job.recipient_email}</p>
            <p className="text-sm">{job.status} · due {new Date(job.scheduled_at).toLocaleString("en-GB", { timeZone: "UTC" })} UTC · attempts: {job.attempts}</p>
            {job.last_error && <p className="break-words text-sm text-clay">{job.last_error}</p>}
            {(job.status === "failed" || job.status === "processing") && (
              <form action={retry} className="mt-2"><input type="hidden" name="id" value={job.id} /><SubmitButton busy="Retrying…">Retry delivery</SubmitButton></form>
            )}
          </article>
        )) : <p className="text-sm">No deliveries yet.</p>}
      </section>
    </main>
  );
}

import Link from "next/link";
import { redirect } from "next/navigation";
import CapsuleEditor from "../../components/forms/CapsuleEditor";
import { parseDraft } from "../../lib/capsule/draft";
import { createClient, getUser } from "../../lib/supabase/server";

export const metadata = { title: "Your capsule · 2027 Time Capsule" };

export default async function Create() {
  const user = await getUser();
  if (!user) redirect("/login?next=/create");
  const { data, error } = await (await createClient())
    .from("capsules")
    .select("title,born_at,predictions,goals,journal_entry,final_letter,status,created_at")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw new Error("Could not load your capsule");
  if (data && data.status !== "draft") redirect("/dashboard");
  return (
    <main className="mx-auto max-w-xl px-5 py-8">
      <nav className="flex flex-wrap items-center gap-3">
        <Link href="/dashboard" className="paper inline-block px-4 py-2">Back to dashboard</Link>
        <a href="/create/photos" className="btn btn-alt">Add photos</a>
        <a href="/create/music" className="btn btn-alt">Add your song</a>
      </nav>
      <p className="my-4 font-hand text-2xl">
        {data ? `Started ${new Date(data.created_at).toLocaleString("en-GB", { dateStyle: "long", timeStyle: "short", timeZone: "UTC" })} UTC` : "A fresh page, just for you."}
      </p>
      <CapsuleEditor initial={parseDraft(data ?? { title: "My 2027 capsule" })} exists={Boolean(data)} />
      <a href="/create/seal" className="btn mt-6">Seal the tin</a>
    </main>
  );
}

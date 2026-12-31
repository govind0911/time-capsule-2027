import Link from "next/link";
import { redirect } from "next/navigation";
import Tin from "../../components/capsule/Tin";
import Countdown from "../../components/scrapbook/Countdown";
import SubmitButton from "../../components/ui/SubmitButton";
import { isOpen } from "../../lib/capsule/open";
import { createClient, getUser } from "../../lib/supabase/server";
import { deleteAccount } from "./actions";

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ deletion?: string }> }) {
  const user = await getUser();
  if (!user) redirect("/login?next=/dashboard");
  const { data, error } = await (await createClient()).from("capsules")
    .select("title,status,delivery_at,journal_entry,final_letter,capsule_photos(id),capsule_songs(id)")
    .eq("user_id", user.id).maybeSingle();
  if (error) throw new Error("Could not load your capsule");
  const draft = data?.status === "draft";
  const open = data ? isOpen(data) : false;
  const steps = data && draft ? [
    ["/create", "Letter and journal", /\S/.test(data.final_letter + data.journal_entry) ? "Started" : "Empty"],
    ["/create/photos", "Photos", `${data.capsule_photos.length} of 10`],
    ["/create/music", "Song", [data.capsule_songs].flat()[0] ? "Chosen" : "None yet"],
  ] : [];
  return (
    <main className="mx-auto flex max-w-md flex-col items-center gap-6 px-5 py-16 text-center">
      {data && !draft && <Tin />}
      {data && !draft && !open && <Countdown />}
      <section className="paper w-full rotate-1 p-8">
        <p className="font-hand text-2xl">Hello, {user.user_metadata.full_name ?? user.email}</p>
        {data ? (
          <>
            <h1 className="my-3 break-words font-head text-4xl font-semibold">{data.title}</h1>
            <p>Status: {data.status}</p>
            <p>Opens 31 December 2027</p>
          </>
        ) : <h1 className="my-3 font-head text-3xl font-semibold">You haven’t started a capsule yet.</h1>}
        <ul className="mt-4 divide-y divide-gold/30 text-left">
          {steps.map(([href, name, state]) => <li key={href}><Link href={href} className="flex justify-between gap-3 py-2 underline"><span>{name}</span><span>{state}</span></Link></li>)}
        </ul>
      </section>
      {(!data || draft) && <Link href="/create" className="btn">{data ? "Edit capsule" : "Start your capsule"}</Link>}
      {draft && <Link href="/create/seal" className="btn btn-alt">Seal the tin</Link>}
      {open && <Link href="/open" className="btn">Open your capsule</Link>}
      <Link href="/" className="paper px-4 py-2">Back to the desk</Link>
      {(await searchParams).deletion && <p role="alert" className="paper p-3 text-clay">Your account wasn’t fully deleted. Try again.</p>}
      <details className="paper w-full p-3">
        <summary className="cursor-pointer text-clay">Delete my account</summary>
        <form action={deleteAccount} className="mt-3 flex flex-col items-center gap-3">
          <p>This removes your capsule, photos and song for good. Type DELETE to confirm.</p>
          <input name="confirm" className="field text-center" aria-label="Type DELETE to confirm" pattern="DELETE" required autoComplete="off" />
          <SubmitButton busy="Deleting…">Delete everything</SubmitButton>
        </form>
      </details>
    </main>
  );
}

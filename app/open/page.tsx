/* eslint-disable @next/next/no-img-element -- short-lived signed URLs */
import Link from "next/link";
import { redirect } from "next/navigation";
import { parseDraft } from "../../lib/capsule/draft";
import { isOpen } from "../../lib/capsule/open";
import { createClient, getUser } from "../../lib/supabase/server";

export const metadata = { title: "Your capsule, opened · 2027 Time Capsule" };

export default async function Open() {
  const user = await getUser();
  if (!user) redirect("/login?next=/open");
  const db = await createClient();
  const { data, error } = await db.from("capsules")
    .select("title,status,delivery_at,predictions,goals,journal_entry,final_letter,capsule_photos(storage_path,display_order),capsule_songs(provider_track_id)")
    .eq("user_id", user.id).maybeSingle();
  if (error) throw new Error("Could not open your capsule");
  if (!data || !isOpen(data)) redirect("/dashboard");
  const d = parseDraft(data);
  const photos = [...data.capsule_photos].sort((a, b) => a.display_order - b.display_order);
  const signed = photos.length ? await db.storage.from("capsule-photos").createSignedUrls(photos.map((p) => p.storage_path), 3600) : null;
  if (signed?.error) throw new Error("Could not open your photos");
  const song = [data.capsule_songs].flat()[0];
  const guesses = [["By the end of 2027, I will have…", d.predictions.will], ["Everyone will be talking about…", d.predictions.talk], ["I bet I will still…", d.predictions.still]];
  const pages = [
    ["Dear future me…", d.final_letter],
    ["My journal", d.journal_entry],
    ["My 2027 goals", d.goals.filter((g) => g.trim()).join("\n")],
    ["My guesses", guesses.filter(([, v]) => v).map((g) => g.join(" ")).join("\n")],
  ];
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 px-5 py-8">
      <Link href="/dashboard" className="paper self-start px-4 py-2">Back to dashboard</Link>
      <h1 className="paper mx-auto -rotate-1 break-words px-5 py-3 text-center font-head text-4xl font-semibold">{d.title}</h1>
      {pages.map(([heading, text]) => text.trim() && (
        <section key={heading} className="paper p-6">
          <h2 className="font-head text-3xl font-semibold">{heading}</h2>
          <p className="mt-3 whitespace-pre-wrap break-words text-[1.05rem] leading-8">{text}</p>
        </section>
      ))}
      <ul className="grid grid-cols-2 gap-4">
        {signed?.data?.map((s, i) => <li key={i} className={`photo ${i % 2 ? "rotate-2" : "-rotate-2"}`}><img src={s.signedUrl ?? undefined} alt={`Photo ${i + 1}`} className="w-full" /></li>)}
      </ul>
      {song && <iframe title="Your song" className="paper aspect-video w-full p-2" src={`https://www.youtube-nocookie.com/embed/${song.provider_track_id}`} referrerPolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture" allowFullScreen />}
    </main>
  );
}

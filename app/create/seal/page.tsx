import Link from "next/link";
import { redirect } from "next/navigation";
import SealForm from "../../../components/forms/SealForm";
import { createClient, getUser } from "../../../lib/supabase/server";

export const metadata = { title: "Seal your capsule · 2027 Time Capsule" };

export default async function Seal() {
  const user = await getUser();
  if (!user) redirect("/login?next=/create/seal");
  const { data, error } = await (await createClient()).from("capsules")
    .select("title,status,journal_entry,final_letter,goals,capsule_photos(id),capsule_songs(title)")
    .eq("user_id", user.id).maybeSingle();
  if (error) throw new Error("Could not load your capsule");
  if (!data) redirect("/create");
  if (data.status !== "draft") redirect("/dashboard");
  const written = (text: string) => /\S/.test(text);
  const ready = written(data.final_letter) || written(data.journal_entry);
  const contents = [
    ["Letter", written(data.final_letter) ? "Written" : "Empty"],
    ["Journal", written(data.journal_entry) ? "Written" : "Empty"],
    ["Goals", (data.goals as string[]).filter(written).length],
    ["Photos", data.capsule_photos.length],
    ["Song", [data.capsule_songs].flat()[0]?.title ?? "None"],
  ];
  return (
    <main className="mx-auto flex max-w-md flex-col items-center gap-5 px-5 py-8 text-center">
      <Link href="/create" className="paper px-4 py-2">Back to your capsule</Link>
      <section className="paper w-full p-6 text-left">
        <h1 className="break-words font-head text-4xl font-semibold">{data.title}</h1>
        <dl className="my-4">
          {contents.map(([name, value]) => (
            <div key={name} className="flex justify-between gap-4 py-1"><dt>{name}</dt><dd className="text-right">{value}</dd></div>
          ))}
        </dl>
        <p className="break-words font-hand text-2xl">Opens 31 December 2027, addressed to {user.email}.</p>
      </section>
      {!ready && <p className="paper px-3 py-1 text-clay">Write your letter or a journal entry first.</p>}
      <SealForm ready={ready} />
    </main>
  );
}

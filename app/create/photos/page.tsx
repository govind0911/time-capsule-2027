import { redirect } from "next/navigation";
import Link from "next/link";
import PhotoBoard from "../../../components/forms/PhotoBoard";
import { createClient, getUser } from "../../../lib/supabase/server";

export const metadata = { title: "Your photos · 2027 Time Capsule" };

export default async function Photos() {
  const user = await getUser();
  if (!user) redirect("/login?next=/create/photos");
  const db = await createClient();
  const { data, error } = await db.from("capsules").select("id,status,capsule_photos(id,storage_path,display_order)").eq("user_id", user.id).maybeSingle();
  if (error) throw new Error("Could not load your photos");
  if (data && data.status !== "draft") redirect("/dashboard");
  const rows = [...(data?.capsule_photos ?? [])].sort((a, b) => a.display_order - b.display_order);
  const signed = rows.length ? await db.storage.from("capsule-photos").createSignedUrls(rows.map((r) => r.storage_path), 3600) : null;
  if (signed?.error) throw new Error("Could not load your photos");
  const photos = rows.map((r, i) => ({ id: r.id, storage_path: r.storage_path, url: signed?.data?.[i].signedUrl ?? "" }));
  return (
    <main className="mx-auto max-w-xl px-5 py-8 text-center">
      <Link href="/create" className="paper inline-block px-4 py-2">Back to your capsule</Link>
      <h1 className="paper mx-auto my-6 w-fit -rotate-1 px-5 py-3 font-head text-4xl font-semibold">Your Polaroids</h1>
      <PhotoBoard userId={user.id} capsuleId={data?.id ?? null} initial={photos} />
    </main>
  );
}

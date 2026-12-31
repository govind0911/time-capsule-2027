import Link from "next/link";
import { redirect } from "next/navigation";
import MusicPicker from "../../../components/forms/MusicPicker";
import { createClient, getUser } from "../../../lib/supabase/server";

export const metadata = { title: "Your song · 2027 Time Capsule" };

export default async function Music() {
  const user = await getUser();
  if (!user) redirect("/login?next=/create/music");
  const { data, error } = await (await createClient()).from("capsules").select("id,status,capsule_songs(provider_track_id,title,artist,artwork_url)").eq("user_id", user.id).maybeSingle();
  if (error) throw new Error("Could not load your song");
  if (data && data.status !== "draft") redirect("/dashboard");
  const song = [data?.capsule_songs].flat()[0];
  return (
    <main className="mx-auto max-w-xl px-5 py-8 text-center">
      <Link href="/create" className="paper inline-block px-4 py-2">Back to your capsule</Link>
      <h1 className="paper mx-auto my-6 w-fit -rotate-1 px-5 py-3 font-head text-4xl font-semibold">Your song</h1>
      <MusicPicker userId={user.id} capsuleId={data?.id ?? null} initial={song ? { id: song.provider_track_id, title: song.title, artist: song.artist, artwork: song.artwork_url ?? "" } : null} />
    </main>
  );
}

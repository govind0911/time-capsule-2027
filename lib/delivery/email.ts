import type { SupabaseClient } from "@supabase/supabase-js";
import { parseDraft } from "../capsule/draft";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const block = (heading: string, text: string) => (text.trim() ? `<h2>${heading}</h2><p style="white-space:pre-wrap">${esc(text)}</p>` : "");
const guesses = [["will", "By the end of 2027, I will have…"], ["talk", "Everyone will be talking about…"], ["still", "I bet I will still…"]] as const;

export async function capsuleEmail(db: SupabaseClient, id: string) {
  const { data, error } = await db.from("capsules")
    .select("title,predictions,goals,journal_entry,final_letter,capsule_photos(storage_path,display_order),capsule_songs(provider_track_id,external_url)")
    .eq("id", id).single();
  if (error) throw new Error("Capsule could not be read");
  const d = parseDraft(data);

  // photos travel as attachments, so the email never depends on an expiring link
  const photos = data.capsule_photos as { storage_path: string; display_order: number }[];
  const attachments: { filename: string; content: string }[] = [];
  for (const [i, photo] of [...photos].sort((a, b) => a.display_order - b.display_order).entries()) {
    const file = await db.storage.from("capsule-photos").download(photo.storage_path);
    if (file.error) throw new Error("A photo could not be read");
    attachments.push({ filename: `photo-${i + 1}.jpg`, content: Buffer.from(await file.data.arrayBuffer()).toString("base64") });
  }

  // the title is fetched again, because stored YouTube data goes stale
  const song = [data.capsule_songs].flat()[0] as { provider_track_id: string; external_url: string } | undefined;
  let track = "Play your song";
  const key = process.env.YOUTUBE_API_KEY;
  if (song && key) {
    const res = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${song.provider_track_id}`, { headers: { "X-Goog-Api-Key": key }, cache: "no-store" }).catch(() => null);
    track = (await res?.json().catch(() => null))?.items?.[0]?.snippet?.title ?? track;
  }

  const html = `<div style="font-family:Georgia,serif;background:#FFF6EA;color:#49352E;padding:24px">
<h1>${esc(d.title)}</h1><p>You sealed this to open on 31 December 2027. Here it is.</p>
${block("Your letter", d.final_letter)}${block("Your journal", d.journal_entry)}${block("Your goals", d.goals.filter((g) => g.trim()).join("\n"))}
${block("Your guesses", guesses.filter(([k]) => d.predictions[k].trim()).map(([k, label]) => `${label} ${d.predictions[k]}`).join("\n"))}
${song ? `<h2>Your song</h2><p><a href="${esc(song.external_url)}">${esc(track)}</a> on YouTube</p>` : ""}${attachments.length ? "<p>Your photos are attached.</p>" : ""}</div>`;
  return { subject: `Your 2027 time capsule: ${d.title}`, html, attachments };
}

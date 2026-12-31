"use client";
/* eslint-disable @next/next/no-img-element -- YouTube thumbnails */
import { useState } from "react";
import { createClient } from "../../lib/supabase/client";

export type Track = { id: string; title: string; artist: string; artwork: string };

export default function MusicPicker({ userId, capsuleId, initial }: { userId: string; capsuleId: string | null; initial: Track | null }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Track[]>([]);
  const [picked, setPicked] = useState(initial);
  const [savedId, setSavedId] = useState(initial?.id);
  const [capsule, setCapsule] = useState(capsuleId);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [spinning, setSpinning] = useState(false);

  async function search(e: React.FormEvent) {
    e.preventDefault();
    setBusy("Searching…"); setMessage(""); setResults([]);
    try {
      const res = await fetch(`/api/youtube/search?q=${encodeURIComponent(query)}`);
      const body = await res.json();
      if (!res.ok) setMessage(body.error);
      else if (body.tracks.length) setResults(body.tracks);
      else setMessage("No songs found. Try the title and artist.");
    } catch {
      setMessage("Couldn’t search. Check your connection.");
    }
    setBusy("");
  }

  async function save(track: Track) {
    setBusy("Saving…"); setMessage("");
    const db = createClient();
    let id = capsule;
    if (!id) {
      const made = await db.from("capsules").insert({ user_id: userId, title: "My 2027 capsule" }).select("id").single();
      if (!made.error) { id = made.data.id as string; setCapsule(id); }
    }
    const failed = !id || (await db.from("capsule_songs").upsert({
      capsule_id: id, provider: "youtube", provider_track_id: track.id, title: track.title, artist: track.artist,
      artwork_url: track.artwork, external_url: `https://www.youtube.com/watch?v=${track.id}`,
    }, { onConflict: "capsule_id" })).error;
    if (failed) setMessage("Your song wasn’t saved. Reload and try again.");
    else setSavedId(track.id);
    setBusy("");
  }

  async function remove() {
    setBusy("Removing…"); setMessage("");
    const { error } = await createClient().from("capsule_songs").delete().eq("capsule_id", capsule!);
    if (error) setMessage("The song wasn’t removed. Try again.");
    else { setPicked(null); setSavedId(undefined); }
    setBusy("");
  }

  const status = busy || message || (!picked ? "No song yet." : picked.id === savedId ? "This song is in your tin." : "Not saved yet.");

  return (
    <div className="flex flex-col gap-5">
      <form onSubmit={search} className="paper p-6 text-left">
        <label className="font-head text-3xl font-semibold">Your song of 2026
          <input type="search" className="field" maxLength={80} placeholder="Song and artist" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        <button className="btn mt-4" disabled={Boolean(busy) || query.trim().length < 2}>Search</button>
      </form>
      <p role="status" className="paper mx-auto w-fit px-3 py-1">{status}</p>
      {results.length > 0 && (
        <section className="paper p-3 text-left">
          <p>Results from YouTube</p>
          <ul>
            {results.map((t) => (
              <li key={t.id}>
                <button type="button" className="flex w-full items-center gap-3 py-2 text-left" onClick={() => { setPicked(t); setResults([]); setMessage(""); }}>
                  <img src={t.artwork} alt="" className="h-14 w-24 object-cover" />
                  <span><b className="block">{t.title}</b>{t.artist}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {picked && (
        <section className="paper flex min-w-0 flex-col items-center gap-3 p-4 sm:p-6">
          <div className={`record ${spinning ? "record-spinning" : ""}`}><img src={picked.artwork} alt="" /></div>
          <button type="button" className="btn btn-alt mx-auto w-full max-w-xs" onClick={() => setSpinning((value) => !value)}>{spinning ? "Pause the vinyl ✦" : "Play & spin the vinyl ▶"}</button>
          <iframe key={picked.id} title={picked.title} className="aspect-video min-h-[190px] w-full max-w-full overflow-hidden rounded-lg" src={`https://www.youtube-nocookie.com/embed/${picked.id}${spinning ? "?autoplay=1" : ""}`} referrerPolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture" allowFullScreen />
          <h2 className="w-full break-words text-center font-head text-2xl font-semibold">{picked.title}</h2>
          <p className="text-center">{picked.artist} on YouTube</p>
          {picked.id !== savedId && <button className="btn" disabled={Boolean(busy)} onClick={() => save(picked)}>Put it in the tin</button>}
          {savedId && <button className="btn btn-alt" disabled={Boolean(busy)} onClick={remove}>Remove saved song</button>}
        </section>
      )}
    </div>
  );
}

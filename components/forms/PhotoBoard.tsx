"use client";
import { useState } from "react";
import { toPolaroid } from "../../lib/photos/polaroid";
import { createClient } from "../../lib/supabase/client";

export type Photo = { id: string; storage_path: string; url: string };
const BUCKET = "capsule-photos";
const MAX = 10;

export default function PhotoBoard({ userId, capsuleId, initial }: { userId: string; capsuleId: string | null; initial: Photo[] }) {
  const [photos, setPhotos] = useState(initial);
  const [capsule, setCapsule] = useState(capsuleId);
  const [busy, setBusy] = useState("");
  const [errors, setErrors] = useState<string[]>([]);

  async function add(files: File[]) {
    const db = createClient();
    const failed: string[] = [];
    const batch = files.slice(0, MAX - photos.length);
    if (batch.length < files.length) failed.push(`Only ${MAX} photos fit in a capsule.`);
    let list = photos;
    let id = capsule;
    for (const [i, file] of batch.entries()) {
      setBusy(`Developing and uploading ${i + 1} of ${batch.length}…`);
      try {
        if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error("use a JPG, PNG or WebP");
        if (file.size > 15_000_000) throw new Error("it’s over 15 MB");
        const blob = await toPolaroid(file);
        if (!id) {
          const made = await db.from("capsules").insert({ user_id: userId, title: "My 2027 capsule" }).select("id").single();
          if (made.error) throw new Error("couldn’t start your capsule, reload and try again");
          id = made.data.id as string;
          setCapsule(id);
        }
        const path = `${userId}/${crypto.randomUUID()}.jpg`;
        const upload = await db.storage.from(BUCKET).upload(path, blob, { contentType: "image/jpeg" });
        if (upload.error) throw new Error("upload failed");
        const row = await db.from("capsule_photos").insert({ capsule_id: id, storage_path: path, display_order: list.length }).select("id").single();
        if (row.error) {
          await db.storage.from(BUCKET).remove([path]);
          throw new Error("couldn’t be saved");
        }
        list = [...list, { id: row.data.id, storage_path: path, url: URL.createObjectURL(blob) }];
        setPhotos(list);
      } catch (e) {
        failed.push(`${file.name}: ${e instanceof Error ? e.message : "upload failed"}`);
      }
    }
    setErrors(failed);
    setBusy("");
  }

  async function reorder(next: Photo[]) {
    const { error } = await createClient().rpc("reorder_photos", { ids: next.map((p) => p.id) });
    if (error) setErrors(["The new order wasn’t saved. Reload and try again."]);
    else setPhotos(next);
  }

  async function move(from: number, by: number) {
    const next = [...photos];
    [next[from], next[from + by]] = [next[from + by], next[from]];
    setBusy("Moving…");
    setErrors([]);
    await reorder(next);
    setBusy("");
  }

  async function remove(photo: Photo) {
    if (!window.confirm("Take this photo out of your capsule?")) return;
    setBusy("Removing…");
    setErrors([]);
    const db = createClient();
    const { error } = await db.from("capsule_photos").delete().eq("id", photo.id);
    if (error) setErrors(["That photo wasn’t removed. Try again."]);
    else {
      await db.storage.from(BUCKET).remove([photo.storage_path]);
      const rest = photos.filter((p) => p.id !== photo.id);
      setPhotos(rest);
      await reorder(rest); // closes the gap in the order
    }
    setBusy("");
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <label className="btn cursor-pointer focus-within:outline-2">
        Add photos
        <input type="file" className="sr-only" multiple accept="image/jpeg,image/png,image/webp" disabled={Boolean(busy) || photos.length >= MAX}
          onChange={(e) => { void add(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
      </label>
      <p role="status" className="paper px-3 py-1">{busy || `${photos.length} of ${MAX} photos`}</p>
      {errors.map((message) => <p key={message} role="alert" className="paper px-3 py-1 text-clay">{message}</p>)}
      <ul className="grid w-full grid-cols-2 gap-4">
        {photos.map((photo, i) => (
          <li key={photo.id} className={`photo ${i % 2 ? "rotate-2" : "-rotate-2"}`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL */}
            <img src={photo.url} alt={`Photo ${i + 1}`} className="w-full" />
            <div className="mt-2 flex justify-center gap-2">
              <button className="paper px-3 py-2" aria-label={`Move photo ${i + 1} earlier`} disabled={Boolean(busy) || i === 0} onClick={() => move(i, -1)}>←</button>
              <button className="paper px-3 py-2" aria-label={`Move photo ${i + 1} later`} disabled={Boolean(busy) || i === photos.length - 1} onClick={() => move(i, 1)}>→</button>
              <button className="paper px-3 py-2 text-clay" aria-label={`Remove photo ${i + 1}`} disabled={Boolean(busy)} onClick={() => remove(photo)}>✕</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

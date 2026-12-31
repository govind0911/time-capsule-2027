"use server";
import { parseDraft, validate } from "../../lib/capsule/draft";
import { createClient, getUser } from "../../lib/supabase/server";

const failed = { error: "We couldn’t save. Your words are still on this page, so try again." };

export async function saveDraft(input: unknown): Promise<{ error: string } | { ok: true }> {
  const user = await getUser();
  if (!user) return { error: "Your session ended. Sign in again in a new tab, then press Save." };
  const draft = parseDraft(input);
  const invalid = validate(draft);
  if (invalid) return { error: invalid };
  const db = await createClient();
  const row = { ...draft, title: draft.title.trim(), born_at: draft.born_at || null };
  const found = await db.from("capsules").select("id,status").eq("user_id", user.id).maybeSingle();
  if (found.error) return failed;
  if (found.data && found.data.status !== "draft") return { error: "This capsule is sealed and can’t be changed." };
  const result = found.data
    ? await db.from("capsules").update(row).eq("id", found.data.id).select("id").single()
    : await db.from("capsules").insert({ ...row, user_id: user.id }).select("id").single();
  return result.error ? failed : { ok: true };
}

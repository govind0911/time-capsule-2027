"use server";
import { createClient as serviceClient } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { env } from "../../lib/supabase/env";
import { createClient, getUser } from "../../lib/supabase/server";

const failed = "/dashboard?deletion=failed";

export async function deleteAccount(form: FormData) {
  const user = await getUser();
  if (!user) redirect("/login?next=/dashboard");
  const key = process.env.SUPABASE_SECRET_KEY;
  if (form.get("confirm") !== "DELETE" || !env.url || !key) redirect(failed);
  const db = serviceClient(env.url, key, { auth: { persistSession: false } });
  // stored files don't cascade with the account, so they go first
  const bucket = db.storage.from("capsule-photos");
  for (;;) {
    const files = await bucket.list(user.id, { limit: 100 });
    if (files.error) redirect(failed);
    if (!files.data.length) break;
    const removed = await bucket.remove(files.data.map((f) => `${user.id}/${f.name}`));
    if (removed.error || !removed.data.length) redirect(failed);
  }
  if ((await db.auth.admin.deleteUser(user.id)).error) redirect(failed);
  await (await createClient()).auth.signOut({ scope: "local" });
  redirect("/");
}

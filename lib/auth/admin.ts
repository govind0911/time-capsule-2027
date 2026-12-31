import { createClient } from "@supabase/supabase-js";
import { notFound } from "next/navigation";
import { env } from "../supabase/env";
import { getUser } from "../supabase/server";

/** Returns a service-role client, only to a Google account listed in ADMIN_EMAILS. */
export async function requireAdmin() {
  const user = await getUser();
  const admins = (process.env.ADMIN_EMAILS ?? "").toLowerCase().split(",").map((s) => s.trim()).filter(Boolean);
  const key = process.env.SUPABASE_SECRET_KEY;
  if (user?.app_metadata.provider !== "google" || !admins.includes(user.email?.toLowerCase() ?? "") || !env.url || !key) notFound();
  return createClient(env.url, key, { auth: { persistSession: false } });
}

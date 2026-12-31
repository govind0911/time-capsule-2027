import { createClient } from "@supabase/supabase-js";
import { notFound, redirect } from "next/navigation";
import { env } from "../supabase/env";
import { getUser } from "../supabase/server";

/** Returns a service-role client only to a Google account listed in ADMIN_EMAILS. */
export async function requireAdmin() {
  const user = await getUser();
  if (!user) redirect("/login?next=/admin");

  const admins = (process.env.ADMIN_EMAILS ?? "").toLowerCase().split(",").map((s) => s.trim()).filter(Boolean);
  if (user.app_metadata.provider !== "google" || !admins.includes(user.email?.toLowerCase() ?? "")) notFound();

  const key = process.env.SUPABASE_SECRET_KEY;
  if (!env.url || !key) {
    throw new Error("Admin access is not configured. Add SUPABASE_SECRET_KEY and ADMIN_EMAILS in Vercel, then redeploy.");
  }

  return createClient(env.url, key, { auth: { persistSession: false } });
}

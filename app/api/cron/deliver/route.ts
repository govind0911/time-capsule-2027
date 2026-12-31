import { createClient } from "@supabase/supabase-js";
import { capsuleEmail } from "../../../../lib/delivery/email";
import { env } from "../../../../lib/supabase/env";

export const maxDuration = 60;

export async function GET(request: Request) {
  const { CRON_SECRET, SUPABASE_SECRET_KEY, RESEND_API_KEY, EMAIL_FROM } = process.env;
  if (!CRON_SECRET || request.headers.get("authorization") !== `Bearer ${CRON_SECRET}`) return new Response("Unauthorized", { status: 401 });
  if (!env.url || !SUPABASE_SECRET_KEY || !RESEND_API_KEY || !EMAIL_FROM) return new Response("Delivery is not configured", { status: 503 });
  const db = createClient(env.url, SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
  let sent = 0, failed = 0;
  const stopAt = Date.now() + 45_000;
  while (Date.now() < stopAt) {
    const claimed = await db.rpc("claim_jobs", { batch: 1 });
    if (claimed.error) return new Response("Could not read the queue", { status: 500 });
    const job = claimed.data?.[0];
    if (!job) break;
    let problem: string | null = null;
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json", "Idempotency-Key": `capsule/${job.id}` },
        body: JSON.stringify({ from: EMAIL_FROM, to: job.recipient_email, ...(await capsuleEmail(db, job.capsule_id)) }),
      });
      if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
    } catch (e) {
      problem = e instanceof Error ? e.message : "Unknown error";
    }
    const done = await db.rpc("finish_job", { job: job.id, err: problem });
    if (problem || done.error) failed++;
    else sent++;
    await new Promise((resolve) => setTimeout(resolve, 600)); // stay under the email rate limit
  }
  const admins = process.env.ADMIN_EMAILS?.split(",").map((s) => s.trim()).filter(Boolean);
  if (failed && admins?.length) {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: EMAIL_FROM, to: admins, subject: `Capsule deliveries failed: ${failed}`, text: "Open /admin to see the errors." }),
    }).catch(() => console.error("Could not send the failure alert"));
  }
  return Response.json({ sent, failed });
}

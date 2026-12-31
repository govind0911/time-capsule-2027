// Runs the real delivery route against a fake Supabase and Resend.
import assert from "node:assert/strict";

Object.assign(process.env, { NEXT_PUBLIC_SUPABASE_URL: "http://supabase.test", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "p", SUPABASE_SECRET_KEY: "s", CRON_SECRET: "c", RESEND_API_KEY: "r", EMAIL_FROM: "a@x.io", ADMIN_EMAILS: "admin@x.io", YOUTUBE_API_KEY: "" });

const job = { id: "j1", capsule_id: "c1", recipient_email: "me@x.io" };
let queue = [job];
let resendStatus = 200;
type Mail = { to: string | string[]; html: string; attachments: { content: string }[] };
const mails: Mail[] = [], finished: { err: string | null }[] = [];
const capsule = {
  title: "T", predictions: { will: "fly" }, goals: ["run"], journal_entry: "", final_letter: "Dear <me>",
  capsule_photos: [{ storage_path: "u/a.jpg", display_order: 0 }],
  capsule_songs: { provider_track_id: "dQw4w9WgXcQ", external_url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" },
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(input instanceof Request ? input.url : input);
  if (url.includes("/rpc/claim_jobs")) return json(queue.splice(0, 1));
  if (url.includes("/rpc/finish_job")) { finished.push(JSON.parse(String(init?.body))); return json(null); }
  if (url.includes("/rest/v1/capsules")) return json(capsule);
  if (url.includes("/storage/v1/object/capsule-photos/")) return new Response("jpg");
  if (url.includes("api.resend.com")) { mails.push(JSON.parse(String(init?.body))); return json({ id: "m" }, resendStatus); }
  throw new Error("unexpected request " + url);
};

const { GET } = await import("../app/api/cron/deliver/route");
const run = (secret: string) => GET(new Request("http://app.test", { headers: { authorization: `Bearer ${secret}` } }));

assert.equal((await run("wrong")).status, 401);
assert.deepEqual(await (await run("c")).json(), { sent: 1, failed: 0 });
assert.equal(mails[0].to, "me@x.io");
assert.match(mails[0].html, /Dear &#60;me&#62;/);
assert.equal(mails[0].attachments[0].content, Buffer.from("jpg").toString("base64"));
assert.equal(finished[0].err, null);

queue = [job]; resendStatus = 500;
assert.deepEqual(await (await run("c")).json(), { sent: 0, failed: 1 });
assert.match(String(finished[1].err), /Resend 500/);
assert.deepEqual(mails.at(-1)?.to, ["admin@x.io"]);
console.log("PASS delivery route: secret, send, escaping, photos, failure, admin alert");

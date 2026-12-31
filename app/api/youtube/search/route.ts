import { NextResponse, type NextRequest } from "next/server";
import { createClient, getUser } from "../../../../lib/supabase/server";

type Item = { id?: { videoId?: string }; snippet?: { title: string; channelTitle: string } };
const chars: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" };
const decode = (s: string) => s.replace(/&(amp|lt|gt|quot|#39);/g, (_, e: string) => chars[e]).slice(0, 200);
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function GET(request: NextRequest) {
  if (!(await getUser())) return fail("Sign in to search for songs.", 401);
  const q = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (q.length < 2 || q.length > 80) return fail("Type 2 to 80 characters.", 400);
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) return fail("Song search isn’t set up yet.", 503);
  if ((await (await createClient()).rpc("take_search")).data === false) return fail("You’ve used today’s searches. Try again tomorrow.", 429);
  const params = new URLSearchParams({ part: "snippet", type: "video", videoEmbeddable: "true", videoSyndicated: "true", videoCategoryId: "10", maxResults: "6", q });
  try {
    const res = await fetch(`https://www.googleapis.com/youtube/v3/search?${params}`, { headers: { "X-Goog-Api-Key": key }, cache: "no-store" });
    const body = await res.json();
    if (!res.ok) return /quota|rateLimit/i.test(JSON.stringify(body))
      ? fail("Song search has reached its limit. Try again tomorrow.", 429)
      : fail("YouTube search failed. Try again.", 502);
    const tracks = ((body.items ?? []) as Item[]).flatMap(({ id, snippet }) => id?.videoId && snippet
      ? [{ id: id.videoId, title: decode(snippet.title), artist: decode(snippet.channelTitle), artwork: `https://i.ytimg.com/vi/${id.videoId}/mqdefault.jpg` }]
      : []);
    return NextResponse.json({ tracks });
  } catch {
    return fail("Couldn’t reach YouTube. Try again.", 502);
  }
}

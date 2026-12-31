import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "../../../lib/auth/safe-next";
import { createClient } from "../../../lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  if (code) {
    const { error } = await (await createClient()).auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(origin + safeNext(searchParams.get("next")));
  }
  const reason = searchParams.get("error") === "access_denied" ? "cancelled" : "failed";
  return NextResponse.redirect(`${origin}/login?error=${reason}`);
}

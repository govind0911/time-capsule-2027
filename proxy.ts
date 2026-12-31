import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { env } from "./lib/supabase/env";

const PROTECTED = /^\/(create|dashboard|admin|open)(\/|$)/;

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  let signedIn = false;
  if (env.ready) {
    const supabase = createServerClient(env.url!, env.key!, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list, headers) => {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
          Object.entries(headers).forEach(([k, v]) => response.headers.set(k, v));
        },
      },
    });
    const { data } = await supabase.auth.getClaims(); // also refreshes the session
    signedIn = Boolean(data?.claims);
  }
  const { pathname } = request.nextUrl;
  if (signedIn || !PROTECTED.test(pathname)) return response;
  const redirect = NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(pathname)}`, request.url));
  response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
  return redirect;
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };

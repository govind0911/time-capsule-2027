import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { env } from "./env";

export async function createClient() {
  const store = await cookies();
  return createServerClient(env.url!, env.key!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Server Components cannot set cookies; proxy.ts refreshes the session.
        }
      },
    },
  });
}

/** Verified with the Supabase Auth server, never read from the cookie alone. */
export async function getUser() {
  await cookies(); // keeps pages that call this dynamic
  if (!env.ready) return null;
  const { data } = await (await createClient()).auth.getUser();
  return data.user;
}

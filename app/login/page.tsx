import Link from "next/link";
import { redirect } from "next/navigation";
import GoogleButton from "../../components/forms/GoogleButton";
import { safeNext } from "../../lib/auth/safe-next";
import { env } from "../../lib/supabase/env";
import { getUser } from "../../lib/supabase/server";

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const query = await searchParams;
  const next = safeNext(query.next);
  if (await getUser()) redirect(next);
  return (
    <main className="mx-auto flex min-h-[75svh] w-full max-w-md flex-col items-center justify-center gap-6 px-4 py-8 text-center sm:px-5 sm:py-16">
      <section className="paper w-full p-5 sm:-rotate-1 sm:p-8">
        <h1 className="font-head text-4xl font-semibold">Open your memory box</h1>
        <p className="my-4">Sign in so your capsule stays yours. No new password.</p>
        {query.error && (
          <p role="alert" className="mb-4 text-clay">
            {query.error === "cancelled" ? "Google sign-in was cancelled. Try again when you’re ready." : "We couldn’t sign you in. Please try again."}
          </p>
        )}
        {env.ready ? <GoogleButton next={next} /> : <p role="alert">Supabase isn’t configured yet. See SETUP.md.</p>}
      </section>
      <Link href="/" className="paper px-4 py-2">Back to the desk</Link>
    </main>
  );
}

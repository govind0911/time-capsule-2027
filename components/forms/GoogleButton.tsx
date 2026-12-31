"use client";
import { useEffect, useState } from "react";
import { createClient } from "../../lib/supabase/client";

export default function GoogleButton({ next }: { next: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    const reset = () => setBusy(false); // browser Back restores the page mid-redirect
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);
  async function signIn() {
    setBusy(true);
    setError("");
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    if (error) {
      setError(error.message);
      setBusy(false);
    }
  }
  return (
    <>
      <button className="btn w-full min-h-14 text-lg shadow-lg" onClick={signIn} disabled={busy}>{busy ? "Opening Google…" : "Continue with Google"}</button>
      {error && <p role="alert" className="mt-3 text-clay">{error}</p>}
    </>
  );
}

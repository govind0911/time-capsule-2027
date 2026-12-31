"use client";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "../../lib/supabase/client";

export default function SealForm({ ready }: { ready: boolean }) {
  const router = useRouter();
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const [error, setError] = useState("");

  async function seal(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    const { error } = await createClient().rpc("seal_capsule", {
      opens: new Date(2027, 11, 31).toISOString(),
      zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    });
    if (!error) {
      setCelebrating(true);
      setBusy(false);
      return;
    }
    setError(error.code === "P0001" ? error.message : "The tin wasn’t sealed. Check your connection and try again.");
    setBusy(false);
  }

  return (
    <>
      <form onSubmit={seal} className="flex flex-col items-center gap-4">
        <label className="paper flex items-start gap-3 p-4 text-left">
          <input type="checkbox" className="mt-1" checked={sure} onChange={(e) => setSure(e.target.checked)} />
          I understand that after sealing I can’t change or delete anything in it.
        </label>
        <button className="btn" disabled={!ready || !sure || busy}>{busy ? "Sealing…" : "Seal the tin"}</button>
        {error && <p role="alert" className="paper px-3 py-1 text-clay">{error}</p>}
      </form>
      {celebrating && (
        <div className="fairy-celebration" role="dialog" aria-modal="true" aria-labelledby="fairy-title">
          <div className="fairy-card">
            <div className="fairy-sparkles" aria-hidden="true">✦　✧　✦　✧　✦</div>
            <div className="fairy-art">
              <Image src="/new-year-fairy-2027.svg" alt="A cheerful anime-inspired fairy waving" width={300} height={300} priority />
            </div>
            <p className="font-hand text-2xl">Your memories are tucked away…</p>
            <h2 id="fairy-title" className="font-head text-4xl font-bold text-clay">Happy New Year 2027!</h2>
            <p>Your time capsule is sealed. See you in the future!</p>
            <button className="btn mt-3" onClick={() => router.replace("/dashboard")}>Continue to my capsule</button>
          </div>
        </div>
      )}
    </>
  );
}

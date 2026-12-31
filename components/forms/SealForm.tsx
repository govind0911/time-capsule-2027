"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "../../lib/supabase/client";

export default function SealForm({ ready }: { ready: boolean }) {
  const router = useRouter();
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function seal(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    const { error } = await createClient().rpc("seal_capsule", {
      opens: new Date(2027, 11, 31).toISOString(), // the same moment the countdown uses
      zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    });
    if (!error) return router.replace("/dashboard");
    setError(error.code === "P0001" ? error.message : "The tin wasn’t sealed. Check your connection and try again.");
    setBusy(false);
  }

  return (
    <form onSubmit={seal} className="flex flex-col items-center gap-4">
      <label className="paper flex items-start gap-3 p-4 text-left">
        <input type="checkbox" className="mt-1" checked={sure} onChange={(e) => setSure(e.target.checked)} />
        I understand that after sealing I can’t change or delete anything in it.
      </label>
      <button className="btn" disabled={!ready || !sure || busy}>{busy ? "Sealing…" : "Seal the tin"}</button>
      {error && <p role="alert" className="paper px-3 py-1 text-clay">{error}</p>}
    </form>
  );
}

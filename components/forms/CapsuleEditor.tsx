"use client";
import { useCallback, useEffect, useState } from "react";
import { saveDraft } from "../../app/create/actions";
import { validate, type Draft } from "../../lib/capsule/draft";

const guesses = [["will", "By the end of 2027, I will have…"], ["talk", "Everyone will be talking about…"], ["still", "I bet I will still…"]] as const;
const pages = [["journal_entry", "My journal"], ["final_letter", "Dear future me…"]] as const;

export default function CapsuleEditor({ initial, exists }: { initial: Draft; exists: boolean }) {
  const [draft, setDraft] = useState(initial);
  const [first] = useState(() => JSON.stringify(initial));
  const [saved, setSaved] = useState(exists ? first : "");
  const [tried, setTried] = useState(first); // stops a failed save from retrying in a loop
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const json = JSON.stringify(draft);
  const changed = json !== (saved || first);
  const invalid = validate(draft);
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));

  const save = useCallback(async (next: Draft) => {
    const sending = JSON.stringify(next);
    setSaving(true);
    setTried(sending);
    setError("");
    try {
      const result = await saveDraft(next);
      if ("error" in result) setError(result.error);
      else setSaved(sending);
    } catch {
      setError("We couldn’t reach the server. Check your connection or sign in again in a new tab.");
    }
    setSaving(false);
  }, []);

  useEffect(() => {
    if (saving || invalid || json === tried) return;
    const timer = setTimeout(() => void save(draft), 1500);
    return () => clearTimeout(timer);
  }, [draft, json, tried, saving, invalid, save]);

  useEffect(() => {
    if (!changed) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changed]);

  const status = saving ? "Saving…" : invalid || error || (changed ? "Unsaved changes" : saved ? "All changes saved" : "Not saved yet");

  return (
    <form className="flex flex-col gap-6" onSubmit={(e) => { e.preventDefault(); if (!saving && !invalid) void save(draft); }}>
      <section className="paper flex flex-col gap-4 p-6">
        <label className="font-head text-2xl font-semibold">Capsule title
          <input className="field" maxLength={80} value={draft.title} onChange={(e) => set({ title: e.target.value })} />
        </label>
        <label className="font-head">Your date and time of birth (optional)
          <input type="datetime-local" className="field" value={draft.born_at} onChange={(e) => set({ born_at: e.target.value })} />
        </label>
      </section>
      <section className="paper flex flex-col gap-4 p-6">
        <h2 className="font-head text-3xl font-semibold">Three guesses about 2027</h2>
        {guesses.map(([key, label]) => (
          <label key={key}>{label}
            <input className="field" maxLength={200} value={draft.predictions[key]} onChange={(e) => set({ predictions: { ...draft.predictions, [key]: e.target.value } })} />
          </label>
        ))}
      </section>
      <section className="paper flex flex-col gap-3 p-6">
        <h2 className="font-head text-3xl font-semibold">My 2027 goals</h2>
        {draft.goals.map((goal, i) => (
          <div key={i} className="flex gap-3">
            <input className="field" aria-label={`Goal ${i + 1}`} maxLength={200} value={goal} onChange={(e) => set({ goals: draft.goals.map((g, j) => (j === i ? e.target.value : g)) })} />
            <button type="button" className="px-2" aria-label={`Remove goal ${i + 1}`} onClick={() => set({ goals: draft.goals.filter((_, j) => j !== i) })}>✕</button>
          </div>
        ))}
        <button type="button" className="btn btn-alt self-start" disabled={draft.goals.length >= 20} onClick={() => set({ goals: [...draft.goals, ""] })}>Add a goal</button>
      </section>
      {pages.map(([key, label]) => (
        <label key={key} className="paper block p-6 font-head text-3xl font-semibold">{label}
          <textarea className="lined" rows={10} maxLength={20000} value={draft[key]} onChange={(e) => set({ [key]: e.target.value })} />
        </label>
      ))}
      <div className="paper sticky bottom-3 flex items-center justify-between gap-3 p-3">
        <p role="status" className={invalid || error ? "text-clay" : ""}>{status}</p>
        <button className="btn" disabled={saving || Boolean(invalid)}>Save</button>
      </div>
    </form>
  );
}

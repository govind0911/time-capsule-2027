export type Draft = {
  title: string;
  born_at: string;
  predictions: { will: string; talk: string; still: string };
  goals: string[];
  journal_entry: string;
  final_letter: string;
};

const str = (v: unknown) => (typeof v === "string" ? v : "");

/** Accepts a database row or untrusted input and returns a well-shaped draft. */
export function parseDraft(input: unknown): Draft {
  const o = (input ?? {}) as Record<string, unknown>;
  const p = (o.predictions ?? {}) as Record<string, unknown>;
  return {
    title: str(o.title),
    born_at: str(o.born_at).slice(0, 16),
    predictions: { will: str(p.will), talk: str(p.talk), still: str(p.still) },
    goals: Array.isArray(o.goals) ? o.goals.map(str) : [],
    journal_entry: str(o.journal_entry),
    final_letter: str(o.final_letter),
  };
}

/** Runs in the browser and again on the server. */
export function validate(d: Draft): string | null {
  if (!d.title.trim()) return "Give your capsule a title.";
  if (d.title.length > 80) return "Keep the title to 80 characters.";
  if (d.born_at && Number.isNaN(Date.parse(d.born_at))) return "Enter a complete date and time.";
  if (d.born_at && Date.parse(d.born_at) > Date.now() + 86_400_000) return "Your date of birth can’t be in the future.";
  if (d.goals.length > 20 || d.goals.some((g) => g.length > 200)) return "Keep to 20 goals of 200 characters each.";
  if (Object.values(d.predictions).some((v) => v.length > 200)) return "Keep each guess to 200 characters.";
  if (d.journal_entry.length > 20000 || d.final_letter.length > 20000) return "The journal and letter are limited to 20,000 characters each.";
  return null;
}

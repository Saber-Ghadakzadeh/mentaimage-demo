// Fictional lifestyle library history so the demo charts are not empty. Picks tools from whatever is in the bank.
import { DEMO_TODAY } from "../config";
import type { CarePlanItem, LifestyleLogEntry, MeasureId, Patient } from "../types";
import type { CheckInSignal, LifestyleTool } from "./bankTypes";
import { LIFESTYLE_TOOLS } from "./data";

const addDays = (iso: string, n: number) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
function rng(seed: number) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function hash(text: string) { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }

export const MEASURE_SIGNAL: Record<MeasureId, CheckInSignal> = {
  sleepQuality: "poor-sleep", sleepHours: "poor-sleep", energy: "low-energy", digestion: "digestion", bowelRegularity: "digestion", mood: "low-mood", stress: "high-stress",
};

/** Up to `n` tools matching the signals (in order), distinct templates first, rotated by a seed for variety. */
export function pickTools(signals: CheckInSignal[], n: number, seed: string, exclude: string[] = []): LifestyleTool[] {
  const pool = LIFESTYLE_TOOLS.filter((t) => !exclude.includes(t.id));
  const off = pool.length ? hash(seed) % pool.length : 0;
  const rotated = [...pool.slice(off), ...pool.slice(0, off)];
  const out: LifestyleTool[] = [];
  for (const s of signals) {
    const t = rotated.find((x) => x.signals.includes(s) && !out.includes(x) && !out.some((o) => o.template === x.template));
    if (t && out.length < n) out.push(t);
  }
  const match = (t: LifestyleTool) => t.signals.some((s) => signals.includes(s));
  for (const t of rotated) if (out.length < n && !out.includes(t) && match(t) && !out.some((o) => o.category === t.category)) out.push(t);
  for (const t of rotated) if (out.length < n && !out.includes(t) && match(t)) out.push(t);
  return out;
}

const SECOND: Partial<Record<CheckInSignal, CheckInSignal>> = { digestion: "low-energy", "low-energy": "poor-sleep", "poor-sleep": "high-stress", "high-stress": "poor-sleep", "low-mood": "high-stress" };

export function seedLifestylePlan(patientId: string, primary: MeasureId, startDate: string, count = 3): CarePlanItem[] {
  const sig = MEASURE_SIGNAL[primary];
  return pickTools([sig, SECOND[sig] ?? "low-energy"], count, patientId).map((t, i) => ({
    id: `${patientId}-cp-l${i}`, category: t.category === "nutrition" ? "nutrition" as const : "lifestyle" as const, title: t.title, detail: t.hook,
    schedule: t.suggestedSchedule, trackAdherence: false, lifestyleToolId: t.id, startDate,
  }));
}

export function seedLifestyleLog(patients: Patient[], carePlans: Record<string, CarePlanItem[]>): LifestyleLogEntry[] {
  const out: LifestyleLogEntry[] = [];
  patients.forEach((p) => {
    const r = rng(hash(`${p.id}-lifestyle`));
    // Patients only see tools the ND chose, so history covers chosen tools from the day each was chosen.
    const items = (carePlans[p.id] ?? []).filter((i) => !!i.lifestyleToolId);
    const since: Record<string, string> = Object.fromEntries(items.map((i) => [i.lifestyleToolId!, i.startDate]));
    const tools = items.map((i) => LIFESTYLE_TOOLS.find((t) => t.id === i.lifestyleToolId)).filter((t): t is LifestyleTool => !!t);
    const rate = p.engagement === "high" ? 0.7 : p.engagement === "moderate" ? 0.45 : 0.2;
    tools.forEach((t, ti) => {
      const lift = ti === 0 ? 1.4 : ti === 1 ? 0.8 : 0.3; // illustrative only
      for (let d = 14; d >= 1; d--) {
        const keepStreak = p.engagement !== "low" && d <= 3 && ti === 0;
        if (!keepStreak && r() > (ti === 2 ? rate * 0.4 : rate)) continue;
        const before = 2 + Math.floor(r() * 2);
        const after = Math.min(5, before + Math.round(lift * r() + (r() < 0.5 ? 0.4 : 0)));
        const date = addDays(DEMO_TODAY, -d);
        if (date < since[t.id]) continue;
        const goal = t.counter?.dailyGoal ?? 0;
        const isCounter = t.template === "counter";
        out.push({
          id: `LL-${p.id}-${t.id}-${d}`, patientId: p.id, toolId: t.id, date, timestamp: `${date}T19:00:00.000Z`,
          minutes: Math.max(1, Math.round(t.minutes * (0.7 + r() * 0.5))),
          count: isCounter ? (t.id === "caffeine-cutoff" ? Math.floor(r() * (goal + 2)) : Math.max(1, goal - 3 + Math.floor(r() * 5))) : t.template === "checklist" ? Math.max(1, (t.checklist?.items.length ?? 3) - Math.floor(r() * 2)) : undefined,
          before: isCounter ? undefined : before, after: isCounter ? undefined : after,
        });
      }
    });
  });
  return out;
}

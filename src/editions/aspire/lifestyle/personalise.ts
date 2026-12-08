// Demo personalisation: simple rules map recent check-ins to CheckInSignal values, then pick matching tools.
// In PulseKey this will be AI-assisted and evidence-based, and the ND decides. No diagnosis or causal claims.
import { DEMO_TODAY } from "../config";
import type { AspireState, MeasureId } from "../types";
import type { CheckInSignal, LifestyleTool } from "./bankTypes";
import { MEASURE_SIGNAL, pickTools } from "./seedLifestyle";
import { addDaysIso } from "./stats";

type Values = Partial<Record<MeasureId, number>>;
type SignalHit = { signal: CheckInSignal; count: number; reason: string };

const RULES: Array<{ signal: CheckInSignal; label: string; test: (v: Values) => boolean }> = [
  { signal: "poor-sleep", label: "low sleep", test: (v) => (v.sleepQuality ?? 10) <= 4 || (v.sleepHours ?? 9) < 6 },
  { signal: "high-stress", label: "high stress", test: (v) => (v.stress ?? 0) >= 7 },
  { signal: "low-energy", label: "low energy", test: (v) => (v.energy ?? 10) <= 4 },
  { signal: "digestion", label: "uncomfortable digestion", test: (v) => (v.digestion ?? 10) <= 4 || (v.bowelRegularity ?? 10) <= 4 },
  { signal: "low-mood", label: "low mood", test: (v) => (v.mood ?? 10) <= 4 },
];

export function checkInSignals(s: AspireState, patientId: string, days = 14): SignalHit[] {
  const since = addDaysIso(DEMO_TODAY, -days);
  const recent = s.checkIns.filter((c) => c.patientId === patientId && c.status === "completed" && c.date > since);
  return RULES.map((r) => {
    const count = recent.filter((c) => r.test(c.values)).length;
    return { signal: r.signal, count, reason: `Based on ${count} check-in${count === 1 ? "" : "s"} with ${r.label} in the last 2 weeks` };
  }).filter((h) => h.count > 0).sort((a, b) => b.count - a.count);
}

export type Suggestion = { tool: LifestyleTool; reason: string };

export function suggestTools(s: AspireState, patientId: string, max = 3): Suggestion[] {
  const inPlan = (s.carePlans[patientId] ?? []).map((i) => i.lifestyleToolId).filter((x): x is string => !!x);
  let hits = checkInSignals(s, patientId);
  const p = s.patients.find((x) => x.id === patientId);
  if (p && !hits.some((h) => h.signal === MEASURE_SIGNAL[p.primaryMeasure])) hits = [...hits, { signal: MEASURE_SIGNAL[p.primaryMeasure], count: 0, reason: "Matches the focus of your check-ins" }];
  const tools = pickTools(hits.map((h) => h.signal), max, `${patientId}-suggest`, inPlan);
  return tools.map((tool) => ({ tool, reason: hits.find((h) => tool.signals.includes(h.signal))?.reason ?? "Matches your recent check-ins" }));
}

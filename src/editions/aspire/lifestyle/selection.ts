// The ND's tool selection for one patient: lifestyle tools in the care plan plus chosen wellness exercises.
// The patient sees only these. Tools chosen since the last visit (or in the last 7 days) are marked "New".
import { DEMO_TODAY, WELLNESS_TOOLS } from "../config";
import type { AspireState } from "../types";
import type { LifestyleTool } from "./bankTypes";
import { addDaysIso, toolById } from "./stats";

export const MIN_TOOLS = 5;

type WellnessTool = (typeof WELLNESS_TOOLS)[number];
export type ChosenLifestyle = { tool: LifestyleTool; date: string; itemId: string; isNew: boolean };
export type ChosenWellness = { tool: WellnessTool; date: string; isNew: boolean };

/** Date from which a chosen tool counts as new: the last visit, or 7 days ago if there is no visit on record. */
export function newCutoff(state: AspireState, patientId: string): { date: string; sinceVisit: boolean } {
  const last = state.patients.find((p) => p.id === patientId)?.lastVisit;
  return last ? { date: last, sinceVisit: true } : { date: addDaysIso(DEMO_TODAY, -7), sinceVisit: false };
}

export function chosenTools(state: AspireState, patientId: string) {
  const cutoff = newCutoff(state, patientId);
  const seen = new Set<string>();
  const lifestyle: ChosenLifestyle[] = [];
  for (const item of state.carePlans[patientId] ?? []) {
    const tool = item.lifestyleToolId ? toolById(item.lifestyleToolId) : undefined;
    if (!tool || seen.has(tool.id)) continue;
    seen.add(tool.id);
    lifestyle.push({ tool, date: item.startDate, itemId: item.id, isNew: item.startDate >= cutoff.date });
  }
  const dates = state.wellnessRecDates?.[patientId] ?? {};
  const recs = state.wellnessRecs[patientId] ?? [];
  const wellness: ChosenWellness[] = WELLNESS_TOOLS.filter((t) => recs.includes(t.id)).map((tool) => {
    const date = dates[tool.id] ?? DEMO_TODAY;
    return { tool, date, isNew: date >= cutoff.date };
  });
  const total = lifestyle.length + wellness.length;
  const newCount = lifestyle.filter((x) => x.isNew).length + wellness.filter((x) => x.isNew).length;
  return { lifestyle, wellness, total, newCount, cutoff };
}

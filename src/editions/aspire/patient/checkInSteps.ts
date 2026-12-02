// Builds the ordered list of check-in steps from the patient's program, care plan and due follow-ups.
import { DEMO_TODAY, MEASURES } from "../config";
import { measureQuestion, selectProgram } from "../store";
import type { AspireState, MeasureId, QuestionType } from "../types";

export type Step =
  | { kind: "measure"; key: string; measureId: MeasureId; text: string; input: "scale" | "number"; min: number; max: number; step: number; unit?: string; lowLabel?: string; highLabel?: string }
  | { kind: "adherence"; key: string; text: string; items: Array<{ id: string; title: string; schedule?: string }> }
  | { kind: "tolerability"; key: string; text: string }
  | { kind: "unexpected" | "reflection"; key: string; text: string }
  | { kind: "custom"; key: string; text: string; input: QuestionType; min: number; max: number; unit?: string }
  | { kind: "followup"; key: string; text: string };

export const FOLLOW_UP_CHOICES = ["Yes, better", "No change", "Yes, worse", "Not sure"];

export function buildSteps(state: AspireState, patientId: string): Step[] {
  const program = selectProgram(state, patientId);
  if (!program) return [];
  const tracked = (state.carePlans[patientId] ?? []).filter((i) => i.category === "supplement" && i.trackAdherence);
  const steps: Step[] = [];
  for (const q of program.questions.filter((x) => x.enabled)) {
    if (q.id === "q-adherence") {
      if (tracked.length) steps.push({ kind: "adherence", key: q.id, text: q.text, items: tracked.map((i) => ({ id: i.id, title: i.title, schedule: i.schedule })) });
    } else if (q.id === "q-tolerability") {
      steps.push({ kind: "tolerability", key: q.id, text: q.text });
    } else if (q.id === "q-unexpected") {
      steps.push({ kind: "unexpected", key: q.id, text: q.text });
    } else if (q.id === "q-reflection") {
      steps.push({ kind: "reflection", key: q.id, text: q.text });
    } else if (q.measureId && !q.custom) {
      const m = MEASURES[q.measureId];
      steps.push({
        kind: "measure", key: q.id, measureId: q.measureId, text: measureQuestion(state, q.measureId),
        input: m.type, min: m.min, max: m.max, step: m.type === "number" ? 0.5 : 1, unit: m.unit, lowLabel: m.lowLabel, highLabel: m.highLabel,
      });
    } else {
      steps.push({ kind: "custom", key: q.id, text: q.text, input: q.type, min: q.min ?? 0, max: q.max ?? 10, unit: q.unit });
    }
  }
  for (const f of program.followUps.filter((x) => x.status === "scheduled" && x.dueDate <= DEMO_TODAY)) {
    steps.push({ kind: "followup", key: f.id, text: f.text });
  }
  return steps;
}

/** Steps that need an answer before moving on. Everything else can be skipped. */
export const isRequired = (s: Step) => s.kind === "measure" && s.input === "scale";

/** Last recorded value for a measure, used as the starting point of number steppers. */
export function lastValue(state: AspireState, patientId: string, measureId: MeasureId): number | undefined {
  const rows = state.checkIns
    .filter((c) => c.patientId === patientId && c.status === "completed" && c.date < DEMO_TODAY && typeof c.values[measureId] === "number")
    .sort((a, b) => a.date.localeCompare(b.date));
  return rows.length ? rows[rows.length - 1].values[measureId] : undefined;
}

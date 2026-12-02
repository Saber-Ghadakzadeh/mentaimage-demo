// Deterministic "Since last visit" summaries derived ONLY from the check-in records.
// No generative AI. No causal claims. Every number can be traced to the rows returned in `evidence`.
import { DEMO_TODAY, MEASURES, PULSEKEY_MAX_GAP_DAYS, SUMMARY_MEASURES } from "./config";
import { addDays, daysBetween } from "./seed";
import type { AspireState, CheckIn, MeasureId, Patient } from "./types";

export type ChangeCategory = "improved_markedly" | "improved" | "little_change" | "declined" | "declined_markedly" | "not_enough_data";

export const CHANGE_LABEL: Record<ChangeCategory, string> = {
  improved_markedly: "Improved markedly",
  improved: "Modest improvement",
  little_change: "Little change",
  declined: "Modest decline",
  declined_markedly: "Declined markedly",
  not_enough_data: "Not enough data",
};
export const CHANGE_TONE: Record<ChangeCategory, "good" | "neutral" | "bad" | "muted"> = {
  improved_markedly: "good", improved: "good", little_change: "neutral", declined: "bad", declined_markedly: "bad", not_enough_data: "muted",
};

export type PeriodKey = "since_last_visit" | "last_14_days" | "last_30_days";
export const PERIOD_LABEL: Record<PeriodKey, string> = {
  since_last_visit: "Since last visit",
  last_14_days: "Last 14 days",
  last_30_days: "Last 30 days",
};

export type MeasureChange = {
  measureId: MeasureId;
  label: string;
  baseline: number | null; // mean of baseline window
  recent: number | null; // mean of most recent 3 completed check-ins in period
  delta: number | null; // recent - baseline (raw units)
  improvement: number | null; // delta oriented so positive = better
  category: ChangeCategory;
  baselineIds: string[];
  recentIds: string[];
  isPresentingConcern: boolean;
};

export type PatientSummary = {
  patientId: string;
  period: { key: PeriodKey; start: string; end: string; label: string };
  measures: MeasureChange[];
  checkInsCompleted: number;
  checkInsScheduled: number;
  missedDates: string[];
  adherencePct: number | null; // % of tracked doses logged as taken in period
  adherenceDetail: Array<{ carePlanItemId: string; title: string; taken: number; logged: number }>;
  openConcerns: CheckIn[]; // patient-reported concerns not yet reviewed (any time)
  periodConcerns: CheckIn[];
  unexpectedChanges: CheckIn[]; // patient-reported unexpected changes in period
  crossSymptom: { headline: string; detail: string; measures: MeasureId[] } | null;
  lines: Array<{ label: string; value: string; tone: "good" | "neutral" | "bad" | "muted" }>; // the compact "Since last visit" list
  evidence: CheckIn[]; // the completed rows used for this summary, oldest first
  lastCheckInDate: string | null;
  nextCheckInDate: string | null;
};

const THRESHOLDS = { scale: [0.75, 2.5], hours: [0.4, 1.2] } as const;

function classify(improvement: number | null, measureId: MeasureId, n: number): ChangeCategory {
  if (improvement === null || n < 2) return "not_enough_data";
  const [small, large] = measureId === "sleepHours" ? THRESHOLDS.hours : THRESHOLDS.scale;
  if (improvement >= large) return "improved_markedly";
  if (improvement >= small) return "improved";
  if (improvement <= -large) return "declined_markedly";
  if (improvement <= -small) return "declined";
  return "little_change";
}

const mean = (vals: number[]) => (vals.length ? vals.reduce((s, v) => s + v, 0) / vals.length : null);
const r1 = (v: number | null) => (v === null ? null : Math.round(v * 10) / 10);

export function periodStart(patient: Patient, key: PeriodKey): string {
  if (key === "last_14_days") return addDays(DEMO_TODAY, -14);
  if (key === "last_30_days") return addDays(DEMO_TODAY, -30);
  return patient.lastVisit;
}

export function patientCheckIns(state: AspireState, patientId: string): CheckIn[] {
  return state.checkIns.filter((c) => c.patientId === patientId).sort((a, b) => a.date.localeCompare(b.date));
}

export function summarizePatient(state: AspireState, patientId: string, key: PeriodKey = "since_last_visit"): PatientSummary {
  const patient = state.patients.find((p) => p.id === patientId);
  if (!patient) throw new Error(`Unknown patient ${patientId}`);
  const start = periodStart(patient, key);
  const all = patientCheckIns(state, patientId);
  const inPeriod = all.filter((c) => c.date > start && c.date <= DEMO_TODAY);
  const completed = inPeriod.filter((c) => c.status === "completed");
  // Baseline: completed check-ins in the 10 days up to and including the period start;
  // if none exist, fall back to the first 2 completed check-ins inside the period.
  const before = all.filter((c) => c.status === "completed" && c.date <= start && daysBetween(c.date, start) <= 10).slice(-3);

  const measures: MeasureChange[] = SUMMARY_MEASURES.map((measureId) => {
    const withValue = (rows: CheckIn[]) => rows.filter((c) => typeof c.values[measureId] === "number");
    const periodRows = withValue(completed);
    const baselineRows = withValue(before).length ? withValue(before) : periodRows.slice(0, 2);
    const recentRows = periodRows.slice(-3).filter((r) => !baselineRows.includes(r));
    const baseline = r1(mean(baselineRows.map((r) => r.values[measureId]!)));
    const recent = r1(mean(recentRows.map((r) => r.values[measureId]!)));
    const delta = baseline !== null && recent !== null ? r1(recent - baseline) : null;
    const improvement = delta === null ? null : MEASURES[measureId].direction === "lower_better" ? -delta : delta;
    return {
      measureId, label: state.wording[measureId]?.label ?? MEASURES[measureId].label, baseline, recent, delta, improvement,
      category: classify(improvement, measureId, baselineRows.length + recentRows.length),
      baselineIds: baselineRows.map((r) => r.id), recentIds: recentRows.map((r) => r.id),
      isPresentingConcern: measureId === patient.primaryMeasure,
    };
  });

  const scheduled = inPeriod.filter((c) => c.status !== "upcoming");
  const plan = state.carePlans[patientId] ?? [];
  const tracked = plan.filter((i) => i.trackAdherence);
  const adherenceDetail = tracked.map((item) => {
    const logged = completed.filter((c) => item.id in c.adherence);
    return { carePlanItemId: item.id, title: item.title, taken: logged.filter((c) => c.adherence[item.id]).length, logged: logged.length };
  });
  const loggedTotal = adherenceDetail.reduce((s, a) => s + a.logged, 0);
  const takenTotal = adherenceDetail.reduce((s, a) => s + a.taken, 0);
  const adherencePct = loggedTotal ? Math.round((takenTotal / loggedTotal) * 100) : null;

  // ---- cross-symptom observation (never causal) ----
  const primary = measures.find((mc) => mc.isPresentingConcern);
  const notablyBetter = measures.filter((mc) => !mc.isPresentingConcern && (mc.category === "improved_markedly" || mc.category === "improved"));
  let crossSymptom: PatientSummary["crossSymptom"] = null;
  const primaryLabel = MEASURES[patient.primaryMeasure].label.toLowerCase();
  if (primary && primary.category !== "not_enough_data") {
    const primaryFlat = primary.category === "little_change" || primary.category === "declined" || primary.category === "declined_markedly";
    const marked = notablyBetter.filter((mc) => mc.category === "improved_markedly");
    const highlight = marked.length ? marked : primaryFlat ? notablyBetter : [];
    if (highlight.length) {
      const names = highlight.map((h) => `${h.label.toLowerCase()} from ${h.baseline} to ${h.recent}`).join(" and ");
      crossSymptom = {
        headline: primaryFlat
          ? `${highlight.map((h) => h.label).join(" & ")} improved while ${primaryLabel} shows ${CHANGE_LABEL[primary.category].toLowerCase()}`
          : `${highlight.map((h) => h.label).join(" & ")} improved markedly; ${primaryLabel}: ${CHANGE_LABEL[primary.category].toLowerCase()}`,
        detail: `Presenting concern: ${patient.presentingConcern}. Patient-reported ${names}. This is an observation from self-reported check-ins and does not indicate what caused the change.`,
        measures: highlight.map((h) => h.measureId),
      };
    }
  }

  const tone = (c: ChangeCategory) => CHANGE_TONE[c];
  const lines: PatientSummary["lines"] = [
    ...measures.filter((mc) => mc.category !== "not_enough_data" || mc.isPresentingConcern).map((mc) => ({ label: mc.label, value: CHANGE_LABEL[mc.category], tone: tone(mc.category) })),
    { label: "Adherence", value: adherencePct === null ? "Not logged" : `${adherencePct}%`, tone: adherencePct === null ? "muted" : adherencePct >= 80 ? "good" : adherencePct >= 60 ? "neutral" : "bad" },
    { label: "Check-ins completed", value: `${completed.length}/${scheduled.length}`, tone: scheduled.length && completed.length / scheduled.length >= 0.8 ? "good" : "neutral" },
  ];

  const upcoming = all.find((c) => c.status === "upcoming" && c.date >= DEMO_TODAY);
  return {
    patientId,
    period: { key, start, end: DEMO_TODAY, label: PERIOD_LABEL[key] },
    measures,
    checkInsCompleted: completed.length,
    checkInsScheduled: scheduled.length,
    missedDates: inPeriod.filter((c) => c.status === "missed").map((c) => c.date),
    adherencePct,
    adherenceDetail,
    openConcerns: all.filter((c) => c.concern && !c.concernReviewed),
    periodConcerns: completed.filter((c) => c.concern),
    unexpectedChanges: completed.filter((c) => c.unexpectedChange),
    crossSymptom,
    lines,
    evidence: completed,
    lastCheckInDate: completed.length ? completed[completed.length - 1].date : null,
    nextCheckInDate: upcoming?.date ?? null,
  };
}

/** Series for charts: one row per completed check-in with all measure values. */
export function trendSeries(state: AspireState, patientId: string, sinceDate?: string) {
  return patientCheckIns(state, patientId)
    .filter((c) => c.status === "completed" && (!sinceDate || c.date >= sinceDate))
    .map((c) => ({ date: c.date, label: c.date.slice(5), ...c.values }));
}

export type PulseKeyStatus = { lastDate: string | null; daysSince: number | null; dueBy: string; daysLeft: number; overdue: boolean };

/** PulseKey weekly minimum: due PULSEKEY_MAX_GAP_DAYS after the last completed PulseKey check-in. */
export function pulseKeyStatus(state: AspireState, patientId: string): PulseKeyStatus {
  const done = patientCheckIns(state, patientId).filter((c) => c.pulseKey && c.date <= DEMO_TODAY);
  const lastDate = done.length ? done[done.length - 1].date : null;
  const dueBy = lastDate ? addDays(lastDate, PULSEKEY_MAX_GAP_DAYS) : DEMO_TODAY;
  const daysLeft = daysBetween(DEMO_TODAY, dueBy);
  return { lastDate, daysSince: lastDate ? daysBetween(lastDate, DEMO_TODAY) : null, dueBy, daysLeft, overdue: daysLeft <= 0 };
}

export type WellnessToolUsage = { toolId: string; recommended: boolean; uses: number; minutes: number; lastUsed: string | null };

/** Wellness tool usage for one patient over the last `days` days (all tools, recommended or not). */
export function wellnessUsage(state: AspireState, patientId: string, days = 30) {
  const since = addDays(DEMO_TODAY, -days);
  const recs = new Set(state.wellnessRecs[patientId] ?? []);
  const rows = state.wellnessUse.filter((u) => u.patientId === patientId && u.date > since && u.date <= DEMO_TODAY);
  const byTool = new Map<string, WellnessToolUsage>();
  rows.forEach((u) => {
    const r = byTool.get(u.toolId) ?? { toolId: u.toolId, recommended: recs.has(u.toolId), uses: 0, minutes: 0, lastUsed: null };
    r.uses += 1; r.minutes += u.minutes; if (!r.lastUsed || u.date > r.lastUsed) r.lastUsed = u.date;
    byTool.set(u.toolId, r);
  });
  const total = rows.length;
  const recommendedUses = rows.filter((u) => recs.has(u.toolId)).length;
  return { total, recommendedUses, otherUses: total - recommendedUses, byTool, recommendedCount: recs.size };
}

/** Simple priority score for ordering the practitioner's patient list (higher = review first). */
export function reviewPriority(s: PatientSummary): number {
  let score = s.openConcerns.length * 10;
  score += s.measures.filter((mc) => mc.category === "declined_markedly").length * 5 + s.measures.filter((mc) => mc.category === "declined").length * 2;
  if (s.crossSymptom) score += 3;
  if (s.checkInsScheduled && s.checkInsCompleted / s.checkInsScheduled < 0.6) score += 2;
  return score;
}

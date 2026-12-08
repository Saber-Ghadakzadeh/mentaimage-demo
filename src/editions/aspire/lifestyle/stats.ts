// Lifestyle log selectors: streaks, daily counts, observed before/after change. Observations only, never causal.
import { DEMO_TODAY } from "../config";
import type { AspireState, LifestyleLogEntry } from "../types";
import { LIFESTYLE_TOOLS } from "./data";

export const addDaysIso = (iso: string, n: number) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const toolById = (id: string) => LIFESTYLE_TOOLS.find((t) => t.id === id);

export const logFor = (s: AspireState, patientId: string, toolId?: string): LifestyleLogEntry[] =>
  (s.lifestyleLog ?? []).filter((e) => e.patientId === patientId && (!toolId || e.toolId === toolId));

/** Consecutive days with a use, ending today (or yesterday if not done yet today). */
export function streak(entries: LifestyleLogEntry[]): number {
  const days = new Set(entries.map((e) => e.date));
  let d = days.has(DEMO_TODAY) ? DEMO_TODAY : addDaysIso(DEMO_TODAY, -1);
  let n = 0;
  while (days.has(d)) { n++; d = addDaysIso(d, -1); }
  return n;
}

/** Last `n` days (oldest first): max count for counters, else number of uses. */
export function lastDays(entries: LifestyleLogEntry[], n = 7, useCount = false) {
  return Array.from({ length: n }, (_, i) => {
    const date = addDaysIso(DEMO_TODAY, i - n + 1);
    const day = entries.filter((e) => e.date === date);
    return { date, value: useCount ? Math.max(0, ...day.map((e) => e.count ?? 0)) : day.length };
  });
}

export const todayCount = (entries: LifestyleLogEntry[]) => Math.max(0, ...entries.filter((e) => e.date === DEMO_TODAY).map((e) => e.count ?? 0));

export function avgChange(entries: LifestyleLogEntry[]): number | null {
  const pairs = entries.filter((e) => e.before && e.after);
  if (!pairs.length) return null;
  return pairs.reduce((s, e) => s + (e.after! - e.before!), 0) / pairs.length;
}

export type HelpingRow = { toolId: string; uses: number; minutes: number; streak: number; change: number | null; rated: number; days: number[] };

export function whatsHelping(s: AspireState, patientId: string, days = 14): HelpingRow[] {
  const since = addDaysIso(DEMO_TODAY, -days);
  const recent = logFor(s, patientId).filter((e) => e.date > since);
  const ids = Array.from(new Set(recent.map((e) => e.toolId))).filter((id) => toolById(id));
  return ids.map((toolId) => {
    const es = recent.filter((e) => e.toolId === toolId);
    return {
      toolId, uses: es.length, minutes: es.reduce((a, e) => a + e.minutes, 0), streak: streak(logFor(s, patientId, toolId)),
      change: avgChange(es), rated: es.filter((e) => e.before && e.after).length, days: lastDays(es, days).map((d) => d.value),
    };
  }).sort((a, b) => b.uses - a.uses);
}

export const formatChange = (c: number) => `${c >= 0 ? "+" : ""}${c.toFixed(1)}`;

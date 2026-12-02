// Deterministic SYNTHETIC future-scale dataset for the manufacturer analytics preview.
// Unrelated to the 15 pilot patients. Seeded PRNG so every reviewer sees identical numbers.
// Figures illustrate the shape of aggregate reporting only; they make no efficacy or causal claim.
import type { Product } from "../types";

export const MIN_CELL = 20; // suppress any group with n < 20

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const MONTHS = ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"];
export const DOMAINS = ["energy", "sleep", "digestion"] as const;
export type Domain = (typeof DOMAINS)[number];

type SynthPatient = { clinic: number; category: Product["category"]; startMonth: number; adherence: number[]; improved: Record<Domain, boolean[]> };

export type SyntheticDataset = {
  clinics: number;
  practitioners: number;
  patients: number;
  adherenceByCategory: Array<{ category: string; n: number; pct: number | null }>;
  outcomeTrend: Array<Record<string, string | number | null>>; // month + per-domain % (null = suppressed)
  outcomeN: number[]; // n per month
  adoption: Array<{ month: string; activePractitioners: number; checkInsPerPatient: number }>;
  smallClinics: { total: number; suppressed: number };
};

export function buildSyntheticDataset(products: Product[]): SyntheticDataset {
  const rnd = mulberry32(20261201);
  const CLINICS = 40, PRACTITIONERS = 120, PATIENTS = 2400;
  const categories = [...new Set(products.map((p) => p.category))];
  // A few rare categories get deliberately small shares so the suppression rule is visible.
  const weights = categories.map((_, i) => (i === categories.length - 1 ? 0.004 : 1 + rnd()));
  const totalW = weights.reduce((a, b) => a + b, 0);
  const pickCategory = () => {
    let r = rnd() * totalW;
    for (let i = 0; i < categories.length; i++) { r -= weights[i]; if (r <= 0) return categories[i]; }
    return categories[0];
  };

  const patients: SynthPatient[] = Array.from({ length: PATIENTS }, () => {
    const startMonth = Math.floor(Math.pow(rnd(), 0.7) * 6);
    const baseAdh = 0.55 + rnd() * 0.4;
    const adherence = MONTHS.map((_, m) => (m < startMonth ? -1 : Math.min(1, Math.max(0, baseAdh - (m - startMonth) * 0.02 + (rnd() - 0.5) * 0.1))));
    const improved = Object.fromEntries(DOMAINS.map((d, di) => [d, MONTHS.map((_, m) => {
      if (m < startMonth) return false;
      const p = 0.18 + 0.07 * Math.min(4, m - startMonth) + di * 0.02 + (rnd() - 0.5) * 0.1;
      return rnd() < p;
    })])) as Record<Domain, boolean[]>;
    return { clinic: Math.floor(Math.pow(rnd(), 1.6) * CLINICS), category: pickCategory(), startMonth, adherence, improved };
  });

  const adherenceByCategory = categories.map((category) => {
    const rows = patients.filter((p) => p.category === category);
    const vals = rows.flatMap((p) => p.adherence.filter((a) => a >= 0));
    const pct = rows.length < MIN_CELL || !vals.length ? null : Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 100);
    return { category, n: rows.length, pct };
  }).sort((a, b) => b.n - a.n);

  const outcomeN = MONTHS.map((_, m) => patients.filter((p) => p.startMonth <= m).length);
  const outcomeTrend = MONTHS.map((month, m) => {
    const active = patients.filter((p) => p.startMonth <= m);
    const row: Record<string, string | number | null> = { month };
    DOMAINS.forEach((d) => {
      row[d] = active.length < MIN_CELL ? null : Math.round((active.filter((p) => p.improved[d][m]).length / active.length) * 100);
    });
    return row;
  });

  const adoption = MONTHS.map((month, m) => {
    const activePractitioners = Math.round(PRACTITIONERS * (0.25 + 0.75 * (1 - Math.pow(1 - (m + 1) / 6, 1.8))));
    const active = outcomeN[m];
    return { month, activePractitioners, checkInsPerPatient: active ? Math.round((5.2 + m * 0.35 + rnd() * 0.4) * 10) / 10 : 0 };
  });

  const perClinic = Array.from({ length: CLINICS }, (_, c) => patients.filter((p) => p.clinic === c).length);
  return {
    clinics: CLINICS, practitioners: PRACTITIONERS, patients: PATIENTS,
    adherenceByCategory, outcomeTrend, outcomeN, adoption,
    smallClinics: { total: CLINICS, suppressed: perClinic.filter((n) => n < MIN_CELL).length },
  };
}

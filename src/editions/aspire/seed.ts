// Deterministic, fictional seed data for the Aspire Health pilot demo.
// Every reload of a fresh browser produces exactly the same records.
import { seedLifestyleLog, seedLifestylePlan } from "./lifestyle/seedLifestyle";
import { DEMO_TODAY, FREQUENCY_DAYS, PROGRAM_TEMPLATES, QUESTION_LIBRARY, WELLNESS_TOOLS } from "./config";
import type {
  ActivityEvent, AspireState, CarePlanItem, CheckIn, Frequency, MeasureId, Patient, Practitioner, Product, Program,
  RefillRequest, ReplenishmentOrder, WellnessUse,
} from "./types";

export const SEED_VERSION = 10;

// ---------- utilities ----------
export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
export function daysBetween(a: string, b: string): number {
  return Math.round((new Date(`${b}T12:00:00Z`).getTime() - new Date(`${a}T12:00:00Z`).getTime()) / 86400000);
}
function mulberry32(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash(text: string) { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const round1 = (v: number) => Math.round(v * 10) / 10;

// ---------- practitioners (illustrative roles, NOT confirmed participants) ----------
export const PRACTITIONERS: Practitioner[] = [
  { id: "ND-A", name: "Dr. Lena Hart, ND", title: "Naturopathic Doctor", illustrativeRole: "Illustrative role · experienced lead ND", focus: "Digestive health, women's health, family care", preferences: { defaultFrequency: "every_3_days", dispensary: "in_clinic", reviewStyle: "summary_first" }, color: "#17A7A3" },
  { id: "ND-B", name: "Dr. Maya Collins, ND", title: "Naturopathic Doctor", illustrativeRole: "Illustrative role · ND returning to practice", focus: "Paediatrics, families, hormone health", preferences: { defaultFrequency: "weekly", dispensary: "both", reviewStyle: "summary_first" }, color: "#6C8CD5" },
  { id: "ND-C", name: "Dr. Sam Okafor, ND", title: "Naturopathic Doctor", illustrativeRole: "Illustrative role · newer, tech-forward ND", focus: "Sleep, stress and energy", preferences: { defaultFrequency: "daily", dispensary: "external", reviewStyle: "detailed" }, color: "#E0A100" },
];

// ---------- products (fictional brands) ----------
export const PRODUCTS: Product[] = [
  { id: "PR-DE", name: "Digestive Enzyme Complex", brand: "Northfield Naturals (fictional)", category: "Digestive support", form: "90 capsules", wholesaleCAD: 24, retailCAD: 42, reorderPoint: 6, parLevel: 18 },
  { id: "PR-FB", name: "Soluble Fibre Blend", brand: "Northfield Naturals (fictional)", category: "Fibre", form: "300 g powder", wholesaleCAD: 18, retailCAD: 32, reorderPoint: 6, parLevel: 16 },
  { id: "PR-PB", name: "Probiotic 30B", brand: "Lumen Botanica (fictional)", category: "Digestive support", form: "30 capsules", wholesaleCAD: 27, retailCAD: 46, reorderPoint: 5, parLevel: 14 },
  { id: "PR-MG", name: "Magnesium Bisglycinate", brand: "Lumen Botanica (fictional)", category: "Minerals", form: "120 capsules", wholesaleCAD: 16, retailCAD: 29, reorderPoint: 8, parLevel: 20 },
  { id: "PR-BC", name: "Active B-Complex", brand: "Northfield Naturals (fictional)", category: "Energy & B-vitamins", form: "60 capsules", wholesaleCAD: 19, retailCAD: 34, reorderPoint: 6, parLevel: 16 },
  { id: "PR-O3", name: "Omega-3 Fish Oil", brand: "Lumen Botanica (fictional)", category: "Omega-3", form: "120 softgels", wholesaleCAD: 26, retailCAD: 44, reorderPoint: 5, parLevel: 12 },
  { id: "PR-AD", name: "Adaptogen Blend", brand: "Cedar & Stone (fictional)", category: "Stress support", form: "60 capsules", wholesaleCAD: 28, retailCAD: 49, reorderPoint: 4, parLevel: 10 },
  { id: "PR-NC", name: "Night Calm (L-theanine)", brand: "Cedar & Stone (fictional)", category: "Sleep support", form: "60 capsules", wholesaleCAD: 21, retailCAD: 38, reorderPoint: 5, parLevel: 12 },
];

const INITIAL_STOCK: Record<string, number> = { "PR-DE": 4, "PR-FB": 11, "PR-PB": 3, "PR-MG": 17, "PR-BC": 9, "PR-O3": 7, "PR-AD": 6, "PR-NC": 2 };

// ---------- patients ----------
type Traj = Partial<Record<MeasureId, [number, number]>>; // value at enrolment -> value today
type PatientSpec = Patient & {
  templateId: string;
  frequency?: Frequency;
  traj: Traj;
  adherenceRate: number;
  supplements: Array<{ productId: string; title: string; schedule: string; channel?: "in_clinic" | "external" }>;
  other: Array<Omit<CarePlanItem, "id" | "startDate" | "trackAdherence">>;
  concerns?: Array<{ daysAgo: number; text: string; level: "mild" | "review"; reviewed?: boolean }>;
  unexpected?: Array<{ daysAgo: number; text: string }>;
  reflections?: Array<{ daysAgo: number; text: string }>;
};

const base = (lastAgo: number, prevGap: number, nextIn: number) => {
  const lastVisit = addDays(DEMO_TODAY, -lastAgo);
  const previousVisit = addDays(lastVisit, -prevGap);
  return { lastVisit, previousVisit, enrolledDate: previousVisit, nextVisit: addDays(DEMO_TODAY, nextIn) };
};

const SPECS: PatientSpec[] = [
  // ---- ND-A (6) ----
  {
    id: "AH-01", name: "Hannah Whitfield", initials: "HW", age: 38, practitionerId: "ND-A", presentingConcern: "Constipation", primaryMeasure: "bowelRegularity",
    ...base(18, 24, 3), techComfort: "high", engagement: "high", templateId: "tpl-digestive",
    storyNote: "Came in for constipation. Bowel regularity has barely moved, but energy has improved markedly since the last visit.",
    traj: { bowelRegularity: [3.2, 3.9], digestion: [4, 4.6], energy: [2, 8.2], sleepQuality: [5, 6.1], mood: [5, 6.6], stress: [6, 4.8], sleepHours: [6.2, 7] },
    adherenceRate: 0.86,
    supplements: [{ productId: "PR-FB", title: "Soluble Fibre Blend", schedule: "1 scoop in water, morning" }, { productId: "PR-DE", title: "Digestive Enzyme Complex", schedule: "1 capsule with lunch and dinner" }],
    other: [{ category: "nutrition", title: "Increase fibre from food", detail: "Add one serving of vegetables or legumes to lunch and dinner." }, { category: "lifestyle", title: "Hydration", detail: "Aim for 6–8 glasses of water across the day." }],
    unexpected: [{ daysAgo: 9, text: "I'm not as tired in the afternoons. I didn't need my 3 pm coffee this week." }, { daysAgo: 2, text: "Energy is much better than before, honestly feels like a different person." }],
    reflections: [{ daysAgo: 5, text: "Still not very regular but trying to keep up with the fibre." }],
  },
  {
    id: "AH-02", name: "Grace Liu", initials: "GL", age: 44, practitionerId: "ND-A", presentingConcern: "Bloating and IBS-type symptoms", primaryMeasure: "digestion",
    ...base(14, 28, 10), techComfort: "medium", engagement: "high", templateId: "tpl-digestive",
    storyNote: "Steady digestive improvement; good adherence.",
    traj: { digestion: [3, 6.4], bowelRegularity: [4.5, 6], energy: [5, 5.6], sleepQuality: [6, 6.2], mood: [6, 6.5], stress: [5, 4.5] },
    adherenceRate: 0.93,
    supplements: [{ productId: "PR-PB", title: "Probiotic 30B", schedule: "1 capsule at bedtime" }],
    other: [{ category: "nutrition", title: "Food and symptom notes", detail: "Note meals on days with more bloating to review together." }],
  },
  {
    id: "AH-03", name: "Rosa Martinez", initials: "RM", age: 67, practitionerId: "ND-A", presentingConcern: "Low energy", primaryMeasure: "energy",
    ...base(21, 35, 7), techComfort: "low", engagement: "moderate", templateId: "tpl-general", frequency: "weekly",
    storyNote: "Lower technical comfort: weekly check-in only. Several missed check-ins.",
    traj: { energy: [4, 5.1], sleepQuality: [5, 5.4], digestion: [6, 6], bowelRegularity: [6, 6.2], mood: [6, 6.4], stress: [4, 4] },
    adherenceRate: 0.7,
    supplements: [{ productId: "PR-BC", title: "Active B-Complex", schedule: "1 capsule with breakfast" }],
    other: [{ category: "lifestyle", title: "Morning walk", detail: "10–15 minute walk after breakfast, weather permitting." }],
  },
  {
    id: "AH-04", name: "Emily Tran", initials: "ET", age: 33, practitionerId: "ND-A", presentingConcern: "Fertility preparation support", primaryMeasure: "stress",
    ...base(10, 28, 18), techComfort: "high", engagement: "high", templateId: "tpl-stress-mood", frequency: "every_3_days",
    storyNote: "Stress improving; reported a possible tolerability concern for review.",
    traj: { stress: [7, 5], mood: [5, 6.2], sleepQuality: [5.5, 6.8], energy: [5, 5.8], digestion: [6, 5.4] },
    adherenceRate: 0.9,
    supplements: [{ productId: "PR-O3", title: "Omega-3 Fish Oil", schedule: "2 softgels with dinner" }, { productId: "PR-MG", title: "Magnesium Bisglycinate", schedule: "2 capsules before bed" }],
    other: [{ category: "modality", title: "Acupuncture (documented in clinic)", detail: "Sessions documented by the practitioner; not tracked in the app." }],
    concerns: [{ daysAgo: 3, text: "Some mild nausea when I take the fish oil before eating.", level: "review" }],
  },
  {
    id: "AH-05", name: "Olivia Bennett", initials: "OB", age: 41, practitionerId: "ND-A", presentingConcern: "Poor sleep", primaryMeasure: "sleepQuality",
    ...base(25, 30, 5), techComfort: "medium", engagement: "moderate", templateId: "tpl-sleep-energy", frequency: "every_3_days",
    storyNote: "Sleep modestly better; digestion slightly worse, worth asking about.",
    traj: { sleepQuality: [3.5, 5], sleepHours: [5.4, 6.3], energy: [4, 4.8], digestion: [6.5, 5], mood: [5, 5.5], stress: [6, 5.6] },
    adherenceRate: 0.78,
    supplements: [{ productId: "PR-NC", title: "Night Calm (L-theanine)", schedule: "1 capsule 30 min before bed" }, { productId: "PR-MG", title: "Magnesium Bisglycinate", schedule: "2 capsules with dinner" }],
    other: [{ category: "lifestyle", title: "Screen-free wind-down", detail: "No screens 30 minutes before bed." }],
    reflections: [{ daysAgo: 4, text: "I took it before bed, but it didn't really help the night I was stressed. Should I take it earlier?" }],
  },
  {
    id: "AH-06", name: "Nadia Haddad", initials: "NH", age: 29, practitionerId: "ND-A", presentingConcern: "Stress and digestive upset", primaryMeasure: "digestion",
    ...base(12, 21, 16), techComfort: "high", engagement: "low", templateId: "tpl-digestive",
    storyNote: "Low engagement: many missed check-ins, so trends are less certain.",
    traj: { digestion: [4, 4.5], stress: [7, 6.5], mood: [5, 5], energy: [5, 5.2], sleepQuality: [5, 5.4], bowelRegularity: [5, 5.2] },
    adherenceRate: 0.55,
    supplements: [{ productId: "PR-AD", title: "Adaptogen Blend", schedule: "1 capsule with breakfast" }],
    other: [{ category: "nutrition", title: "Regular meal times", detail: "Three meals at consistent times; avoid skipping breakfast." }],
  },
  // ---- ND-B (5) ----
  {
    id: "AH-07", name: "Claire Dumont", initials: "CD", age: 36, practitionerId: "ND-B", presentingConcern: "Postpartum fatigue", primaryMeasure: "energy",
    ...base(16, 28, 12), techComfort: "medium", engagement: "high", templateId: "tpl-sleep-energy", frequency: "weekly",
    storyNote: "Energy improving; sleep limited by infant care.",
    traj: { energy: [3, 5.4], sleepQuality: [3, 3.6], sleepHours: [5, 5.3], mood: [5, 6.2], stress: [6, 5.5], digestion: [6, 6.3] },
    adherenceRate: 0.82,
    supplements: [{ productId: "PR-BC", title: "Active B-Complex", schedule: "1 capsule with breakfast" }, { productId: "PR-O3", title: "Omega-3 Fish Oil", schedule: "2 softgels with dinner", channel: "external" }],
    other: [{ category: "lifestyle", title: "Rest when possible", detail: "Short daytime rest when the baby naps." }],
  },
  {
    id: "AH-08", name: "Daniel Shaw", initials: "DS", age: 52, practitionerId: "ND-B", presentingConcern: "Digestive discomfort after meals", primaryMeasure: "digestion",
    ...base(20, 28, 8), techComfort: "low", engagement: "moderate", templateId: "tpl-digestive", frequency: "weekly",
    storyNote: "Digestion improved; sleep also better (cross-symptom).",
    traj: { digestion: [4, 6.6], bowelRegularity: [5, 6.1], sleepQuality: [4, 6.5], energy: [5, 5.5], mood: [6, 6.3], stress: [5, 4.6] },
    adherenceRate: 0.8,
    supplements: [{ productId: "PR-DE", title: "Digestive Enzyme Complex", schedule: "1 capsule with largest meal" }],
    other: [{ category: "nutrition", title: "Slower meals", detail: "Chew well and take 20 minutes for main meals." }],
    unexpected: [{ daysAgo: 6, text: "Sleeping through the night more often." }],
  },
  {
    id: "AH-09", name: "Priya Raman", initials: "PR", age: 31, practitionerId: "ND-B", presentingConcern: "Hormone-related mood changes", primaryMeasure: "mood",
    ...base(9, 28, 20), techComfort: "high", engagement: "high", templateId: "tpl-stress-mood", frequency: "every_3_days",
    storyNote: "Mood declining recently, with a concern flagged for review.",
    traj: { mood: [6, 4.2], stress: [5, 6.8], sleepQuality: [6, 5.1], energy: [6, 5], digestion: [6, 6] },
    adherenceRate: 0.88,
    supplements: [{ productId: "PR-MG", title: "Magnesium Bisglycinate", schedule: "2 capsules before bed" }],
    other: [{ category: "lifestyle", title: "Cycle and mood notes", detail: "Optional notes on mood through the month." }],
    concerns: [{ daysAgo: 2, text: "Feeling much lower this week and having trouble sleeping. Would like to talk before my next visit.", level: "review" }],
  },
  {
    id: "AH-10", name: "Leah Goldberg", initials: "LG", age: 45, practitionerId: "ND-B", presentingConcern: "Constipation", primaryMeasure: "bowelRegularity",
    ...base(15, 28, 13), techComfort: "medium", engagement: "moderate", templateId: "tpl-digestive", frequency: "every_3_days",
    storyNote: "Regularity improving well; stress also lower.",
    traj: { bowelRegularity: [3, 6.8], digestion: [4, 6], energy: [5, 5.4], sleepQuality: [6, 6.1], mood: [6, 6.6], stress: [6, 4.4] },
    adherenceRate: 0.84,
    supplements: [{ productId: "PR-FB", title: "Soluble Fibre Blend", schedule: "1 scoop in water, evening", channel: "external" }, { productId: "PR-MG", title: "Magnesium Bisglycinate", schedule: "2 capsules with dinner" }],
    other: [{ category: "nutrition", title: "Morning warm water", detail: "A glass of warm water on waking." }],
  },
  {
    id: "AH-11", name: "Marcus Reid", initials: "MR", age: 58, practitionerId: "ND-B", presentingConcern: "Low energy and poor sleep", primaryMeasure: "sleepQuality",
    ...base(28, 35, 2), techComfort: "low", engagement: "low", templateId: "tpl-general", frequency: "weekly",
    storyNote: "Low engagement and low tech comfort; follow-up visit soon.",
    traj: { sleepQuality: [4, 4.4], energy: [4, 4.2], digestion: [6, 6], mood: [5, 5.1], stress: [5, 5.2], bowelRegularity: [6, 6] },
    adherenceRate: 0.5,
    supplements: [{ productId: "PR-NC", title: "Night Calm (L-theanine)", schedule: "1 capsule before bed" }],
    other: [{ category: "modality", title: "Hydrotherapy (documented in clinic)", detail: "Documented by the practitioner during visits." }],
  },
  // ---- ND-C (4) ----
  {
    id: "AH-12", name: "Jordan Price", initials: "JP", age: 27, practitionerId: "ND-C", presentingConcern: "Stress and poor sleep", primaryMeasure: "sleepQuality",
    ...base(14, 21, 7), techComfort: "high", engagement: "high", templateId: "tpl-sleep-energy", frequency: "daily",
    storyNote: "Daily monitoring; sleep improved markedly and mood followed.",
    traj: { sleepQuality: [3, 7.2], sleepHours: [5.2, 7.1], energy: [4, 6.5], mood: [4.5, 6.8], stress: [7.5, 4.8], digestion: [6, 6.2] },
    adherenceRate: 0.9,
    supplements: [{ productId: "PR-NC", title: "Night Calm (L-theanine)", schedule: "1 capsule 30 min before bed", channel: "external" }, { productId: "PR-AD", title: "Adaptogen Blend", schedule: "1 capsule with breakfast", channel: "external" }],
    other: [{ category: "lifestyle", title: "Consistent wake time", detail: "Same wake time every day, including weekends." }],
  },
  {
    id: "AH-13", name: "Aisha Kamara", initials: "AK", age: 34, practitionerId: "ND-C", presentingConcern: "Afternoon energy crashes", primaryMeasure: "energy",
    ...base(11, 21, 10), techComfort: "high", engagement: "moderate", templateId: "tpl-sleep-energy", frequency: "daily",
    storyNote: "Energy little changed; digestion improved unexpectedly.",
    traj: { energy: [4, 4.4], digestion: [4, 6.6], bowelRegularity: [5, 6.5], sleepQuality: [6, 6.2], sleepHours: [6.5, 6.7], mood: [6, 6.2], stress: [5, 5] },
    adherenceRate: 0.75,
    supplements: [{ productId: "PR-BC", title: "Active B-Complex", schedule: "1 capsule with breakfast", channel: "external" }],
    other: [{ category: "nutrition", title: "Protein at breakfast", detail: "Include a source of protein with breakfast." }],
    unexpected: [{ daysAgo: 4, text: "Less bloating after lunch, which I wasn't expecting." }],
  },
  {
    id: "AH-14", name: "Ben Novak", initials: "BN", age: 40, practitionerId: "ND-C", presentingConcern: "Work stress", primaryMeasure: "stress",
    ...base(19, 21, 9), techComfort: "high", engagement: "moderate", templateId: "tpl-stress-mood", frequency: "every_3_days",
    storyNote: "Stress modestly lower; adherence dipping.",
    traj: { stress: [7, 5.8], mood: [5, 5.8], sleepQuality: [5, 5.6], energy: [5, 5.3], digestion: [6, 6] },
    adherenceRate: 0.62,
    supplements: [{ productId: "PR-AD", title: "Adaptogen Blend", schedule: "1 capsule with breakfast", channel: "external" }],
    other: [{ category: "lifestyle", title: "Lunch break outside", detail: "15 minutes outdoors at lunch on workdays." }],
    concerns: [{ daysAgo: 8, text: "Ran out of the adaptogen last week, not sure if I should reorder.", level: "mild", reviewed: true }],
  },
  {
    id: "AH-15", name: "Sophie Laurent", initials: "SL", age: 25, practitionerId: "ND-C", presentingConcern: "Digestive discomfort", primaryMeasure: "digestion",
    ...base(7, 21, 21), techComfort: "high", engagement: "high", templateId: "tpl-digestive", frequency: "daily",
    storyNote: "Recently seen; early data only.",
    traj: { digestion: [4, 5.2], bowelRegularity: [5, 5.6], energy: [6, 6.3], sleepQuality: [6, 6.4], mood: [6, 6.6], stress: [5, 4.6] },
    adherenceRate: 0.92,
    supplements: [{ productId: "PR-PB", title: "Probiotic 30B", schedule: "1 capsule at bedtime", channel: "external" }],
    other: [{ category: "nutrition", title: "Reduce late-night eating", detail: "Finish eating 2–3 hours before bed." }],
  },
];

const ENGAGEMENT_COMPLETION = { high: 0.94, moderate: 0.78, low: 0.55 } as const;

function buildCheckIns(spec: PatientSpec, frequency: Frequency, carePlan: CarePlanItem[]): CheckIn[] {
  const rnd = mulberry32(hash(spec.id));
  const step = FREQUENCY_DAYS[frequency];
  const total = Math.max(1, daysBetween(spec.enrolledDate, DEMO_TODAY));
  const out: CheckIn[] = [];
  const tracked = carePlan.filter((item) => item.trackAdherence);
  for (let day = step; day <= total; day += step) {
    const date = addDays(spec.enrolledDate, day);
    const daysAgo = daysBetween(date, DEMO_TODAY);
    const id = `${spec.id}-${date}`;
    if (daysAgo === 0) { out.push({ id, patientId: spec.id, date, status: "upcoming", values: {}, adherence: {}, source: "seed" }); continue; }
    // scripted entries are always completed so their text is visible
    const scripted = [...(spec.concerns ?? []), ...(spec.unexpected ?? []), ...(spec.reflections ?? [])].some((e) => Math.abs(e.daysAgo - daysAgo) < step / 2 + 0.01);
    const completed = scripted || rnd() < ENGAGEMENT_COMPLETION[spec.engagement];
    if (!completed) { out.push({ id, patientId: spec.id, date, status: "missed", values: {}, adherence: {}, source: "seed" }); continue; }
    const t = day / total;
    const values: CheckIn["values"] = {};
    (Object.entries(spec.traj) as Array<[MeasureId, [number, number]]>).forEach(([measure, [a, b]]) => {
      // ease-in curve for the hero energy story so the change lands after the last visit
      const late = (measure === "energy" && spec.id === "AH-01") || (spec.id === "AH-09" && (measure === "mood" || measure === "stress"));
      const shaped = Math.pow(t, late ? 2.4 : 1.5);
      const noise = (rnd() - 0.5) * (measure === "sleepHours" ? 0.5 : 0.9);
      const v = a + (b - a) * shaped + noise;
      values[measure] = measure === "sleepHours" ? round1(clamp(v, 3, 10)) : Math.round(clamp(v, 0, 10));
    });
    const adherence: Record<string, boolean> = {};
    tracked.forEach((item) => { adherence[item.id] = rnd() < spec.adherenceRate; });
    const match = <T extends { daysAgo: number }>(list?: T[]) => list?.find((e) => Math.abs(e.daysAgo - daysAgo) < step / 2 + 0.01);
    const concern = match(spec.concerns);
    const unexpected = match(spec.unexpected);
    const reflection = match(spec.reflections);
    out.push({
      id, patientId: spec.id, date, status: "completed", values, adherence,
      tolerability: concern ? concern.level : "none",
      concern: concern?.text, concernReviewed: concern?.reviewed ?? (concern ? false : undefined),
      unexpectedChange: unexpected?.text, reflection: reflection?.text, source: "seed",
      pulseKey: hash(id) % 7 !== 0 && !(spec.id === "AH-03" && daysAgo <= 9) ? { voice: 3, drawing: 2, stress: values.stress ?? 5 } : undefined,
    });
  }
  return out;
}

// ND-recommended wellness tools per patient (illustrative)
const WELLNESS_RECS: Record<string, string[]> = {
  "AH-01": ["coherent-breathing", "body-scan"],
  "AH-02": ["box-breathing", "body-scan"],
  "AH-04": ["4-7-8-breathing", "loving-kindness", "progressive-muscle-relaxation"],
  "AH-05": ["4-7-8-breathing", "progressive-muscle-relaxation", "body-scan"],
  "AH-06": ["box-breathing", "name-it-to-tame-it", "5-4-3-2-1"],
  "AH-09": ["coherent-breathing", "gratitude-trio", "name-it-to-tame-it"],
  "AH-12": ["4-7-8-breathing", "box-breathing", "dbt-stop"],
  "AH-14": ["box-breathing", "dbt-stop", "cold-face"],
};

// Fallback exercises for patients without a hand-picked list, so every patient has at least 2.
const DEFAULT_WELLNESS: Record<MeasureId, string[]> = {
  sleepQuality: ["4-7-8-breathing", "body-scan"], sleepHours: ["4-7-8-breathing", "body-scan"], energy: ["coherent-breathing", "cold-face"],
  digestion: ["coherent-breathing", "progressive-muscle-relaxation"], bowelRegularity: ["coherent-breathing", "body-scan"],
  mood: ["gratitude-trio", "loving-kindness"], stress: ["box-breathing", "5-4-3-2-1"],
};

function buildWellnessUse(patients: Patient[], recsBy: Record<string, string[]>, datesBy: Record<string, Record<string, string>>): WellnessUse[] {
  const out: WellnessUse[] = [];
  patients.forEach((p) => {
    const rnd = mulberry32(hash(`${p.id}-wellness`));
    const allRecs = recsBy[p.id] ?? [];
    const rate = p.engagement === "high" ? 0.55 : p.engagement === "moderate" ? 0.35 : 0.15;
    for (let d = 35; d >= 1; d--) {
      if (rnd() > rate) continue;
      // Patients only see chosen tools, so uses start on the day each tool was chosen
      const day = addDays(DEMO_TODAY, -d);
      const pool = allRecs.filter((id) => (datesBy[p.id]?.[id] ?? "") <= day);
      if (!pool.length) continue;
      const toolId = pool[Math.floor(rnd() * pool.length)];
      const tool = WELLNESS_TOOLS.find((t) => t.id === toolId)!;
      const endedEarly = rnd() < 0.15;
      out.push({ id: `WU-${p.id}-${d}`, patientId: p.id, toolId, date: addDays(DEMO_TODAY, -d), minutes: endedEarly ? Math.max(1, Math.round(tool.minutes / 2)) : tool.minutes, endedEarly });
    }
  });
  return out;
}

// Illustrative appointments today (0) and tomorrow (1), so the ND can review before each visit
const APPOINTMENTS: Record<string, [number, string]> = {
  "AH-01": [0, "10:00"], "AH-05": [0, "14:30"], "AH-04": [1, "09:30"], "AH-03": [1, "11:00"],
  "AH-11": [0, "13:00"], "AH-07": [1, "10:30"], "AH-12": [0, "16:00"], "AH-13": [1, "15:00"],
};

export function createSeedState(): AspireState {
  const patients: Patient[] = [];
  const programs: Program[] = [];
  const carePlans: Record<string, CarePlanItem[]> = {};
  const wellnessRecs: Record<string, string[]> = {};
  const wellnessRecDates: Record<string, Record<string, string>> = {};
  const checkIns: CheckIn[] = [];
  SPECS.forEach((spec) => {
    const { templateId, frequency: freqOverride, traj: _t, adherenceRate: _a, supplements, other, concerns: _c, unexpected: _u, reflections: _r, ...patient } = spec;
    const appt = APPOINTMENTS[spec.id];
    if (appt) { patient.nextVisit = addDays(DEMO_TODAY, appt[0]); patient.nextVisitTime = appt[1]; }
    patients.push(patient);
    const practitioner = PRACTITIONERS.find((p) => p.id === spec.practitionerId)!;
    const template = PROGRAM_TEMPLATES.find((tpl) => tpl.id === templateId)!;
    const frequency = freqOverride ?? practitioner.preferences.defaultFrequency;
    const plan: CarePlanItem[] = [
      ...supplements.map((s, i) => ({ id: `${spec.id}-cp-s${i}`, category: "supplement" as const, title: s.title, detail: `Practitioner-recommended. ${s.channel === "external" ? "Ordered through external dispensary." : "Dispensed in clinic."}`, productId: s.productId, schedule: s.schedule, channel: s.channel ?? "in_clinic", trackAdherence: true, startDate: spec.enrolledDate })),
      ...other.map((o, i) => ({ ...o, id: `${spec.id}-cp-o${i}`, trackAdherence: false, startDate: spec.enrolledDate })),
    ];
    // ND tool selection: 3 lifestyle tools + at least 2 wellness exercises; 1 to 3 of them chosen recently.
    const lifestyle = seedLifestylePlan(spec.id, spec.primaryMeasure, spec.enrolledDate, 3);
    const recs = (WELLNESS_RECS[spec.id] ?? []).length >= 2 ? [...WELLNESS_RECS[spec.id]] : Array.from(new Set([...(WELLNESS_RECS[spec.id] ?? []), ...DEFAULT_WELLNESS[spec.primaryMeasure]]));
    const recDates: Record<string, string> = Object.fromEntries(recs.map((id) => [id, spec.enrolledDate]));
    const recent = (Number(spec.id.replace(/\D/g, "")) % 3) + 1;
    const recentDates = [patient.lastVisit, patient.lastVisit, addDays(DEMO_TODAY, -2)];
    const slots: Array<(date: string) => void> = [
      (date) => { lifestyle[lifestyle.length - 1].startDate = date; },
      (date) => { recDates[recs[recs.length - 1]] = date; },
      (date) => { recDates[recs[recs.length - 2]] = date; },
    ];
    slots.slice(0, recent).forEach((apply, i) => apply(recentDates[i]));
    wellnessRecs[spec.id] = recs;
    wellnessRecDates[spec.id] = recDates;
    carePlans[spec.id] = [...plan, ...lifestyle];
    programs.push({
      id: `PG-${spec.id}`, patientId: spec.id, templateId, name: template.name, frequency, pulseKeyWeekly: true,
      questions: QUESTION_LIBRARY.map((q) => ({ ...q, enabled: template.questionIds.includes(q.id) })),
      followUps: spec.id === "AH-01"
        ? [{ id: "FU-AH-01-1", text: "Since starting the new plan, have you noticed any change in your energy levels?", dueDate: DEMO_TODAY, measureId: "energy", status: "scheduled", createdBy: "ND-A" }]
        : spec.id === "AH-05"
          ? [{ id: "FU-AH-05-1", text: "Is your digestion any different since you started magnesium with dinner?", dueDate: addDays(DEMO_TODAY, 2), measureId: "digestion", status: "scheduled", createdBy: "ND-A" }]
          : [],
      updatedAt: spec.enrolledDate,
    });
    checkIns.push(...buildCheckIns(spec, frequency, plan));
  });

  // ---- refills, replenishment and operational history ----
  const refills: RefillRequest[] = [
    { id: "RF-1001", patientId: "AH-01", productId: "PR-FB", carePlanItemId: "AH-01-cp-s0", requestedOn: addDays(DEMO_TODAY, -1), status: "pending", channel: "in_clinic", patientNote: "Almost out, would like to pick up Thursday." },
    { id: "RF-1002", patientId: "AH-04", productId: "PR-O3", carePlanItemId: "AH-04-cp-s0", requestedOn: addDays(DEMO_TODAY, -2), status: "pending", channel: "in_clinic" },
    { id: "RF-1003", patientId: "AH-12", productId: "PR-NC", carePlanItemId: "AH-12-cp-s0", requestedOn: addDays(DEMO_TODAY, -1), status: "pending", channel: "external" },
    { id: "RF-0998", patientId: "AH-02", productId: "PR-PB", carePlanItemId: "AH-02-cp-s0", requestedOn: addDays(DEMO_TODAY, -9), status: "fulfilled", channel: "in_clinic", decidedOn: addDays(DEMO_TODAY, -8) },
    { id: "RF-0995", patientId: "AH-14", productId: "PR-AD", carePlanItemId: "AH-14-cp-s0", requestedOn: addDays(DEMO_TODAY, -8), status: "approved", channel: "external", decidedOn: addDays(DEMO_TODAY, -7), clinicNote: "Recommendation sent via external dispensary (simulated)." },
    { id: "RF-0990", patientId: "AH-05", productId: "PR-MG", carePlanItemId: "AH-05-cp-s1", requestedOn: addDays(DEMO_TODAY, -15), status: "rejected", channel: "in_clinic", decidedOn: addDays(DEMO_TODAY, -14), clinicNote: "Plan under review at next visit." },
  ];
  const replenishments: ReplenishmentOrder[] = [
    { id: "PO-301", productId: "PR-PB", qty: 12, createdOn: addDays(DEMO_TODAY, -3), status: "ordered" },
    { id: "PO-297", productId: "PR-MG", qty: 12, createdOn: addDays(DEMO_TODAY, -20), status: "received", receivedOn: addDays(DEMO_TODAY, -16) },
    { id: "PO-290", productId: "PR-DE", qty: 10, createdOn: addDays(DEMO_TODAY, -38), status: "received", receivedOn: addDays(DEMO_TODAY, -34) },
  ];
  const activity: ActivityEvent[] = [];
  const rnd = mulberry32(42);
  for (let d = 56; d >= 1; d--) {
    PRODUCTS.forEach((p) => {
      if (rnd() < 0.16) activity.push({ id: `AE-${d}-${p.id}`, date: addDays(DEMO_TODAY, -d), kind: rnd() < 0.3 ? "external_recommendation" : "dispensed", productId: p.id, qty: 1 + Math.floor(rnd() * 2) });
    });
  }
  replenishments.forEach((r) => {
    activity.push({ id: `AE-${r.id}-o`, date: r.createdOn, kind: "replenishment_ordered", productId: r.productId, qty: r.qty });
    if (r.receivedOn) activity.push({ id: `AE-${r.id}-r`, date: r.receivedOn, kind: "replenishment_received", productId: r.productId, qty: r.qty });
  });

  return {
    version: SEED_VERSION,
    practitioners: PRACTITIONERS,
    patients,
    programs,
    carePlans,
    checkIns,
    products: PRODUCTS,
    inventory: PRODUCTS.map((p) => ({ productId: p.id, onHand: INITIAL_STOCK[p.id] ?? 10 })),
    refills,
    replenishments,
    activity: activity.sort((a, b) => a.date.localeCompare(b.date)),
    validations: [
      { id: "VS-AH-01-1", patientId: "AH-01", date: addDays(DEMO_TODAY, -42), instrument: "pss10", score: 24, recordedBy: "ND-A" },
      { id: "VS-AH-01-2", patientId: "AH-01", date: addDays(DEMO_TODAY, -18), instrument: "pss10", score: 19, recordedBy: "ND-A" },
      { id: "VS-AH-12-1", patientId: "AH-12", date: addDays(DEMO_TODAY, -14), instrument: "pss10", score: 27, recordedBy: "ND-C" },
    ],
    wellnessRecs,
    wellnessRecDates,
    wellnessUse: buildWellnessUse(patients, wellnessRecs, wellnessRecDates),
    lifestyleLog: seedLifestyleLog(patients, carePlans),
    wording: {},
    terminology: {},
  };
}

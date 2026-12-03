// Aspire Health pilot edition configuration.
// All wording here is a DRAFT for review by Dr. Odessa Gill, ND and Melanie.
import { CLINIC_EDITION_BASE, withOverrides } from "../../core/editions";
import type { CarePlanCategory, Frequency, Measure, MeasureId, ProgramQuestion } from "./types";

export const DEMO_TODAY = "2026-12-01"; // fixed so the illustrative data is stable for every reviewer
export const STORAGE_KEY = "pulsekey-aspire-demo-v1";
export const FEEDBACK_EMAIL = "saber@mentaimage.com";
/** Google Apps Script web app URL that emails feedback to FEEDBACK_EMAIL and logs it in a Sheet
 *  (see docs/ASPIRE_FEEDBACK_SETUP.md). Empty = fall back to opening an email. */
export const FEEDBACK_ENDPOINT = "https://script.google.com/macros/s/AKfycbzDEbTEVU5GtRL3wzt-MkADq0mkwtG3mYY2dAxaaGTaYlecJ7TEWOOy-LgYX685wfKpMQ/exec";
export const BASE_PATH = "/aspire";

export const ASPIRE_EDITION = withOverrides(CLINIC_EDITION_BASE, {
  id: "clinic-aspire-pilot-demo",
  name: "PulseKey Practitioner Edition · Aspire Health pilot demo",
  // Odessa does not want another messaging inbox in her workflow: messaging is OFF for this edition.
  features: { practitionerMessaging: false, manufacturerAnalyticsPreview: true },
  terminology: { practitioner: "ND", practitioners: "Practitioners", modality: "Modality", visit: "Visit" },
  branding: { partnerLabel: "Proposed collaboration demo with Aspire Health (not an endorsement)" },
});

export const MEASURES: Record<MeasureId, Measure> = {
  sleepQuality: { id: "sleepQuality", label: "Sleep", question: "How well did you sleep last night?", type: "scale", min: 0, max: 10, lowLabel: "Very poorly", highLabel: "Very well", direction: "higher_better", group: "Sleep", color: "#6C8CD5" },
  sleepHours: { id: "sleepHours", label: "Sleep hours", question: "About how many hours did you sleep?", type: "number", min: 0, max: 14, unit: "h", direction: "higher_better", group: "Sleep", color: "#9DB2E6" },
  energy: { id: "energy", label: "Energy", question: "How is your energy today?", type: "scale", min: 0, max: 10, lowLabel: "Exhausted", highLabel: "Full of energy", direction: "higher_better", group: "Energy", color: "#E0A100" },
  digestion: { id: "digestion", label: "Digestion", question: "How comfortable has your digestion been (bloating, gas, discomfort)?", type: "scale", min: 0, max: 10, lowLabel: "Very uncomfortable", highLabel: "Very comfortable", direction: "higher_better", group: "Digestion", color: "#17A7A3" },
  bowelRegularity: { id: "bowelRegularity", label: "Bowel regularity", question: "How regular and easy have your bowel movements been?", type: "scale", min: 0, max: 10, lowLabel: "Not at all", highLabel: "Very regular", direction: "higher_better", group: "Digestion", color: "#0F7C78" },
  mood: { id: "mood", label: "Mood", question: "How has your mood been?", type: "scale", min: 0, max: 10, lowLabel: "Very low", highLabel: "Very good", direction: "higher_better", group: "Mood & stress", color: "#A57BD8" },
  stress: { id: "stress", label: "Stress", question: "How stressed have you felt?", type: "scale", min: 0, max: 10, lowLabel: "Not at all", highLabel: "Extremely", direction: "lower_better", group: "Mood & stress", color: "#D9776A" },
};

/** Measures shown in the "Since last visit" summary, in display order. */
export const SUMMARY_MEASURES: MeasureId[] = ["digestion", "bowelRegularity", "energy", "sleepQuality", "mood", "stress"];

export const FREQUENCY_LABEL: Record<Frequency, string> = {
  daily: "Daily",
  every_3_days: "Every 3 days",
  weekly: "Weekly",
};
export const FREQUENCY_DAYS: Record<Frequency, number> = { daily: 1, every_3_days: 3, weekly: 7 };

export const CARE_PLAN_CATEGORY_LABEL: Record<CarePlanCategory, string> = {
  lifestyle: "Lifestyle recommendation",
  nutrition: "Nutritional intervention",
  supplement: "Supplement / product",
  modality: "Practitioner-documented modality",
};

// ---- Question library (wording editable in the program builder) ----
const m = (id: MeasureId, category: ProgramQuestion["category"]): ProgramQuestion => ({
  id: `q-${id}`, measureId: id, text: MEASURES[id].question, type: MEASURES[id].type === "number" ? "number" : "scale",
  min: MEASURES[id].min, max: MEASURES[id].max, unit: MEASURES[id].unit, category, enabled: true,
});

export const QUESTION_LIBRARY: ProgramQuestion[] = [
  m("sleepQuality", "Sleep"),
  m("sleepHours", "Sleep"),
  m("energy", "Energy"),
  m("digestion", "Digestion"),
  m("bowelRegularity", "Digestion"),
  m("mood", "Mood & stress"),
  m("stress", "Mood & stress"),
  { id: "q-adherence", text: "Did you take your supplements as agreed?", type: "yesno", category: "Adherence", enabled: true },
  { id: "q-timing", text: "Did you take them at the agreed time (for example, with a meal or before bed)?", type: "yesno", category: "Adherence", enabled: false },
  { id: "q-tolerability", text: "Any new symptoms, side effects or concerns you want your practitioner to review?", type: "text", category: "Tolerability", enabled: true },
  { id: "q-unexpected", text: "Have you noticed anything else change, better or worse, even if it seems unrelated?", type: "text", category: "Reflection", enabled: true },
  { id: "q-reflection", text: "Anything else you would like to share? (optional)", type: "text", category: "Reflection", enabled: true },
  { id: "q-bm-count", text: "How many bowel movements did you have yesterday?", type: "number", min: 0, max: 10, category: "Digestion", enabled: false },
  { id: "q-water", text: "About how many glasses of water did you drink yesterday?", type: "number", min: 0, max: 20, category: "Custom", enabled: false },
];

export type ProgramTemplate = { id: string; name: string; description: string; questionIds: string[]; frequency: Frequency };

export const PROGRAM_TEMPLATES: ProgramTemplate[] = [
  { id: "tpl-digestive", name: "Digestive health check-in", description: "Digestion, bowel regularity and energy, with adherence and tolerability.", questionIds: ["q-digestion", "q-bowelRegularity", "q-energy", "q-sleepQuality", "q-mood", "q-adherence", "q-tolerability", "q-unexpected", "q-reflection"], frequency: "every_3_days" },
  { id: "tpl-sleep-energy", name: "Sleep & energy check-in", description: "Sleep quality and duration, daytime energy and mood.", questionIds: ["q-sleepQuality", "q-sleepHours", "q-energy", "q-mood", "q-digestion", "q-adherence", "q-timing", "q-tolerability", "q-unexpected", "q-reflection"], frequency: "daily" },
  { id: "tpl-stress-mood", name: "Stress & mood check-in", description: "Stress, mood and sleep, with optional reflection.", questionIds: ["q-stress", "q-mood", "q-sleepQuality", "q-energy", "q-digestion", "q-adherence", "q-tolerability", "q-unexpected", "q-reflection"], frequency: "weekly" },
  { id: "tpl-general", name: "General wellness check-in", description: "A light weekly snapshot across all core areas.", questionIds: ["q-sleepQuality", "q-energy", "q-digestion", "q-bowelRegularity", "q-mood", "q-stress", "q-adherence", "q-tolerability", "q-unexpected"], frequency: "weekly" },
];

/** PulseKey (voice + drawing) must be completed at least once in this many days. */
export const PULSEKEY_MAX_GAP_DAYS = 7;

/** Validated questionnaires an ND can record at a visit, to compare with PulseKey scores.
 *  Licensing must be confirmed before production use (see pilot plan). */
export const VALIDATION_INSTRUMENTS = [
  { id: "pss10", label: "PSS-10 (Perceived Stress Scale)", min: 0, max: 40, higherIs: "more stress" },
  { id: "cbi-personal", label: "CBI personal burnout (Copenhagen)", min: 0, max: 100, higherIs: "more burnout" },
] as const;
export type ValidationInstrumentId = (typeof VALIDATION_INSTRUMENTS)[number]["id"];

// ---- Wellness tools: the exercises that already exist in the PulseKey app ----
// ids match mobile/src/data/wellnessExercises.ts in mentAImage/main, so recommendations
// and usage logs (WellnessCompletion.exerciseId) map 1:1 to the production app.
export const WELLNESS_CATEGORIES = [
  { id: "breathing", label: "Breathing", short: "Guided breath patterns that calm the nervous system." },
  { id: "grounding", label: "Grounding", short: "Anchor yourself in the present when your mind races." },
  { id: "somatic", label: "Body & Somatic", short: "Release tension through gentle movement and body awareness." },
  { id: "cognitive", label: "Cognitive", short: "Tools to step back from sticky thoughts." },
  { id: "mindfulness", label: "Mindfulness", short: "Practices that build steady, present attention." },
] as const;
export type WellnessCategoryId = (typeof WELLNESS_CATEGORIES)[number]["id"];

export const WELLNESS_TOOLS: Array<{ id: string; title: string; category: WellnessCategoryId; minutes: number }> = [
  { id: "box-breathing", title: "Box Breathing", category: "breathing", minutes: 4 },
  { id: "4-7-8-breathing", title: "4-7-8 Breathing", category: "breathing", minutes: 3 },
  { id: "coherent-breathing", title: "Coherent Breathing", category: "breathing", minutes: 5 },
  { id: "nadi-shodhana", title: "Nadi Shodhana (alternate nostril)", category: "breathing", minutes: 5 },
  { id: "5-4-3-2-1", title: "5-4-3-2-1 Grounding", category: "grounding", minutes: 5 },
  { id: "cold-face", title: "Cold Face Reset", category: "grounding", minutes: 2 },
  { id: "body-scan", title: "Body Scan", category: "somatic", minutes: 8 },
  { id: "progressive-muscle-relaxation", title: "Progressive Muscle Relaxation", category: "somatic", minutes: 10 },
  { id: "dbt-stop", title: "DBT STOP Skill", category: "cognitive", minutes: 3 },
  { id: "name-it-to-tame-it", title: "Name It to Tame It", category: "cognitive", minutes: 4 },
  { id: "gratitude-trio", title: "Gratitude Trio", category: "mindfulness", minutes: 3 },
  { id: "loving-kindness", title: "Loving-Kindness", category: "mindfulness", minutes: 6 },
];

/** Care plan suggestions per category (draft wording for ND review; editable after choosing). */
export const CARE_PLAN_SUGGESTIONS: Record<"lifestyle" | "nutrition" | "modality", Array<{ title: string; detail: string; schedule?: string }>> = {
  lifestyle: [
    { title: "Evening wind-down routine", detail: "Dim lights and no screens for 30 minutes before bed.", schedule: "Every evening" },
    { title: "Consistent wake time", detail: "Same wake time every day, including weekends.", schedule: "Daily" },
    { title: "Morning walk or time outdoors", detail: "10 to 20 minutes outside, ideally in daylight.", schedule: "Daily" },
    { title: "Hydration", detail: "Aim for 6 to 8 glasses of water across the day.", schedule: "Daily" },
    { title: "Gentle movement", detail: "Stretching, yoga or a walk after meals.", schedule: "Most days" },
    { title: "Regular meal times", detail: "Three meals at consistent times; avoid skipping breakfast.", schedule: "Daily" },
    { title: "Screen-free hour", detail: "One hour without screens, for example after dinner.", schedule: "Daily" },
    { title: "Stress breaks during the workday", detail: "A 2 to 5 minute pause every few hours.", schedule: "Workdays" },
  ],
  nutrition: [
    { title: "Increase fibre from food", detail: "Add one serving of vegetables or legumes to lunch and dinner." },
    { title: "Protein at breakfast", detail: "Include a source of protein with breakfast." },
    { title: "Food and symptom notes", detail: "Note meals on days with more symptoms, to review together." },
    { title: "Reduce late-night eating", detail: "Finish eating 2 to 3 hours before bed." },
    { title: "Elimination trial (as directed)", detail: "Follow the foods and timeline agreed at the visit." },
    { title: "Slower, mindful meals", detail: "Chew well and take about 20 minutes for main meals." },
  ],
  modality: [
    { title: "Botanical medicine (as prescribed)", detail: "Preparation, dose and timing as documented by the practitioner." },
    { title: "Homeopathy (as prescribed)", detail: "Remedy and repetition schedule as documented by the practitioner." },
    { title: "Hydrotherapy: contrast shower", detail: "Technique and timing as shown at the visit." },
    { title: "Hydrotherapy: constitutional hydrotherapy", detail: "In-clinic or at home, as documented." },
    { title: "Acupuncture (in clinic)", detail: "Sessions documented by the practitioner." },
  ],
};

export const SELF_CARE_RESOURCES = [
  { id: "r-breath", title: "Two-minute breathing reset", minutes: 2, tag: "Stress" },
  { id: "r-sleep", title: "Wind-down routine checklist", minutes: 4, tag: "Sleep" },
  { id: "r-fibre", title: "Adding fibre gradually: a practical guide", minutes: 5, tag: "Digestion" },
  { id: "r-hydration", title: "Hydration habits that stick", minutes: 3, tag: "Energy" },
];

export const DISCLAIMER_SHORT = "Prototype · Illustrative data only";
export const DISCLAIMER_LONG =
  "This is a prototype for requirements review. All practitioners, patients, products and results are fictional. It is not a clinical tool, does not provide diagnosis or treatment advice, and does not imply that any product caused any change.";

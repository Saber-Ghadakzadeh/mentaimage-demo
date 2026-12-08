// Shared schema for the ND lifestyle tool bank (non-clinical lifestyle and behaviour tools).
// Content lives in bank.ts; interactive runners live in this folder.
// No supplement, botanical or homeopathic dosing and no disease claims belong in this bank.

export type LifestyleTemplate = "interval" | "session" | "counter" | "checklist" | "journal";

/** Top-level categories. Each has subcategories (see LIFESTYLE_CATEGORIES in bank.ts). */
export type LifestyleCategoryId = "sleep" | "movement" | "nutrition" | "hydrotherapy" | "stress" | "nature" | "reflection";

export type LifestyleCategory = {
  id: LifestyleCategoryId;
  label: string;
  /** lucide-react icon name, e.g. "Moon". */
  icon: string;
  /** Accent hex colour for cards and runners. */
  color: string;
  subcategories: Array<{ id: string; label: string }>;
};

/** Signals from check-ins that can make a tool a personalised suggestion (demo uses simple rules; production uses AI + evidence). */
export type CheckInSignal = "poor-sleep" | "high-stress" | "low-energy" | "digestion" | "low-mood" | "low-activity" | "tension" | "screen-time";

export type IntervalPhase = { label: string; seconds: number; cue: string; tone: "warm" | "cool" | "neutral" };

export type LifestyleTool = {
  id: string; // kebab-case, unique
  title: string; // short, max ~4 words
  category: LifestyleCategoryId;
  subcategory: string; // id from the category's subcategories
  template: LifestyleTemplate;
  /** One line, max ~12 words, shown on the card. */
  hook: string;
  /** Patient "why", max 2 short sentences, plain language, no disease claims. */
  why: string;
  /** For the ND: evidence level and one-line summary. */
  evidence: { level: "strong" | "moderate" | "emerging" | "traditional"; note: string; sources: string[] };
  /** Short steps, max ~10 words each, 2 to 6 steps. Used by session, checklist and as the "how" for others. */
  steps: string[];
  /** Safety notes, short. Empty array if none. */
  cautions: string[];
  minutes: number; // typical duration
  suggestedSchedule: string; // e.g. "Daily, after dinner"
  signals: CheckInSignal[];
  // Template-specific settings:
  interval?: { phases: IntervalPhase[]; rounds: number };
  session?: { targetMinutes: number };
  counter?: { unit: string; dailyGoal: number; max: number };
  checklist?: { items: string[] };
  journal?: { prompts: string[]; minutes: number };
};

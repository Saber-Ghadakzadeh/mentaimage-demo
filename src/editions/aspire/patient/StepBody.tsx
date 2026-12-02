// Renders one check-in step and its answer summary for the review screen.
import { Flag } from "lucide-react";
import type { MeasureId } from "../types";
import { FOLLOW_UP_CHOICES, type Step } from "./checkInSteps";
import { ChoiceChips, NumberInput, ScaleInput, TextInput, YesNoInput } from "./QuestionInputs";

export type Answers = {
  values: Partial<Record<MeasureId, number>>;
  adherence: Record<string, boolean>;
  concern: string;
  flag: boolean;
  unexpected: string;
  reflection: string;
  custom: Record<string, string | number | boolean>;
  followUps: Record<string, { choice?: string; note?: string }>;
};

export function StepBody({ step, answers, update, numberDefault }: {
  step: Step; answers: Answers; update: (fn: (a: Answers) => Answers) => void; numberDefault: number;
}) {
  switch (step.kind) {
    case "measure": {
      const v = answers.values[step.measureId];
      const set = (n: number) => update((a) => ({ ...a, values: { ...a.values, [step.measureId]: n } }));
      return step.input === "scale"
        ? <ScaleInput label={step.text} value={v} min={step.min} max={step.max} lowLabel={step.lowLabel} highLabel={step.highLabel} onChange={set} />
        : <NumberInput label={step.text} value={v ?? numberDefault} min={step.min} max={step.max} step={step.step} unit={step.unit} onChange={set} />;
    }
    case "adherence":
      return (
        <div className="space-y-5">
          {step.items.map((item) => (
            <div key={item.id}>
              <p className="text-lg font-bold text-[#123F52]">{item.title}</p>
              {item.schedule && <p className="mb-2 text-sm text-[#5E767E]">{item.schedule}</p>}
              <YesNoInput label={`Took ${item.title} as agreed`} yesLabel="Yes" noLabel="Not today" value={answers.adherence[item.id]}
                onChange={(b) => update((a) => ({ ...a, adherence: { ...a.adherence, [item.id]: b } }))} />
            </div>
          ))}
        </div>
      );
    case "tolerability":
      return (
        <div className="space-y-3">
          <TextInput label={step.text} value={answers.concern} onChange={(t) => update((a) => ({ ...a, concern: t }))} placeholder="Describe it in your own words (optional)" />
          <label className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border p-4 text-base font-semibold transition ${answers.flag ? "border-[#B64A3C]/40 bg-[#FBE9E6] text-[#A03E31]" : "border-[#123F52]/15 bg-white text-[#123F52]"}`}>
            <input type="checkbox" className="size-5 accent-[#B64A3C]" checked={answers.flag} onChange={(e) => update((a) => ({ ...a, flag: e.target.checked }))} />
            <Flag className="size-4" /> Flag this for my practitioner to review
          </label>
          <p className="text-sm text-[#5E767E]">Not monitored in real time. For urgent concerns, call the clinic or 911.</p>
        </div>
      );
    case "unexpected":
      return <TextInput label={step.text} value={answers.unexpected} onChange={(t) => update((a) => ({ ...a, unexpected: t }))} />;
    case "reflection":
      return <TextInput label={step.text} value={answers.reflection} onChange={(t) => update((a) => ({ ...a, reflection: t }))} />;
    case "followup": {
      const cur = answers.followUps[step.key] ?? {};
      const set = (patch: { choice?: string; note?: string }) => update((a) => ({ ...a, followUps: { ...a.followUps, [step.key]: { ...cur, ...patch } } }));
      return (
        <div className="space-y-3">
          <ChoiceChips label={step.text} options={FOLLOW_UP_CHOICES} value={cur.choice} onChange={(choice) => set({ choice })} />
          <TextInput label="Add a note" value={cur.note} onChange={(note) => set({ note })} placeholder="Add a few words (optional)" />
        </div>
      );
    }
    case "custom": {
      const v = answers.custom[step.key];
      const set = (val: string | number | boolean) => update((a) => ({ ...a, custom: { ...a.custom, [step.key]: val } }));
      if (step.input === "yesno") return <YesNoInput label={step.text} value={typeof v === "boolean" ? v : undefined} onChange={set} />;
      if (step.input === "scale") return <ScaleInput label={step.text} value={typeof v === "number" ? v : undefined} min={step.min} max={step.max} onChange={set} />;
      if (step.input === "number") return <NumberInput label={step.text} value={typeof v === "number" ? v : numberDefault} min={step.min} max={step.max} step={1} unit={step.unit} onChange={set} />;
      return <TextInput label={step.text} value={typeof v === "string" ? v : ""} onChange={set} />;
    }
  }
}

/** Short human-readable answer, or null if not answered. */
export function answerSummary(step: Step, a: Answers): string | null {
  switch (step.kind) {
    case "measure": {
      const v = a.values[step.measureId];
      return v === undefined ? null : step.input === "scale" ? `${v} / ${step.max}` : `${v}${step.unit === "h" ? " hours" : step.unit ?? ""}`;
    }
    case "adherence": {
      const parts = step.items.filter((i) => a.adherence[i.id] !== undefined).map((i) => `${i.title}: ${a.adherence[i.id] ? "yes" : "not today"}`);
      return parts.length ? parts.join(" · ") : null;
    }
    case "tolerability":
      return a.concern.trim() || a.flag ? `${a.concern.trim() || "(no details)"}${a.flag ? " · flagged for review" : ""}` : null;
    case "unexpected": return a.unexpected.trim() || null;
    case "reflection": return a.reflection.trim() || null;
    case "followup": {
      const f = a.followUps[step.key];
      return followUpText(f);
    }
    case "custom": {
      const v = a.custom[step.key];
      if (v === undefined || v === "") return null;
      return typeof v === "boolean" ? (v ? "Yes" : "No") : `${v}${step.unit ? ` ${step.unit}` : ""}`;
    }
  }
}

export const followUpText = (f?: { choice?: string; note?: string }) => {
  if (!f) return null;
  const parts = [f.choice, f.note?.trim()].filter(Boolean);
  return parts.length ? parts.join(": ") : null;
};

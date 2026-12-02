// Shared helpers for the Aspire practitioner workspace.
import type { PatientSummary, PeriodKey } from "../summary";
import type { AspireState, Patient } from "../types";

export type TabKey = "review" | "programs" | "inventory" | "settings";
export const TABS: Array<{ key: TabKey; label: string }> = [
  { key: "review", label: "Patients" },
  { key: "programs", label: "Programs" },
  { key: "inventory", label: "Inventory & orders" },
  { key: "settings", label: "Settings" },
];
export const ALL_PRACTITIONERS = "all";
export const PERIOD_KEYS: PeriodKey[] = ["since_last_visit", "last_14_days", "last_30_days"];

export const isTab = (v: string | null): v is TabKey => !!v && TABS.some((t) => t.key === v);
export const isPeriod = (v: string | null): v is PeriodKey => !!v && (PERIOD_KEYS as string[]).includes(v);

/** Patients visible for the selected practitioner (or the whole clinic). */
export function patientsFor(state: AspireState, nd: string): Patient[] {
  return nd === ALL_PRACTITIONERS ? state.patients : state.patients.filter((p) => p.practitionerId === nd);
}

export const inputClass =
  "w-full rounded-xl border border-[#123F52]/15 bg-white px-3 py-2 text-sm text-[#123F52] placeholder:text-[#9AAAB0] focus:border-[#17A7A3] focus:outline-none focus:ring-4 focus:ring-[#17A7A3]/15";
export const labelClass = "mb-1 block text-xs font-semibold text-[#5E767E]";

export function SectionTitle({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
      <h3 className="font-display text-lg font-semibold text-[#123F52]">{children}</h3>
      {aside && <div className="text-xs text-[#7C8E93]">{aside}</div>}
    </div>
  );
}

export function Segmented<T extends string>({ value, options, onChange, size = "md", ariaLabel }: {
  value: T; options: Array<{ value: T; label: string }>; onChange: (v: T) => void; size?: "sm" | "md"; ariaLabel?: string;
}) {
  return (
    <div role="radiogroup" aria-label={ariaLabel} className="inline-flex flex-wrap gap-1 rounded-xl bg-[#EEF4F2] p-1">
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={o.value === value} onClick={() => onChange(o.value)}
          className={`rounded-lg font-bold transition ${size === "sm" ? "px-2.5 py-1 text-[11px]" : "px-3 py-1.5 text-xs"} ${o.value === value ? "bg-white text-[#123F52] shadow-sm" : "text-[#4B6A73] hover:bg-white/60"}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, label, description }: { checked: boolean; onChange: (v: boolean) => void; label: React.ReactNode; description?: React.ReactNode }) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition ${checked ? "bg-[#17A7A3]" : "bg-[#C9D5D3]"}`}>
        <span className={`absolute top-0.5 size-4 rounded-full bg-white shadow transition ${checked ? "left-[18px]" : "left-0.5"}`} />
      </button>
      <span className="text-sm">
        <span className="font-semibold text-[#123F52]">{label}</span>
        {description && <span className="block text-xs text-[#7C8E93]">{description}</span>}
      </span>
    </label>
  );
}

export function DraftWordingNote({ className = "" }: { className?: string }) {
  return <p className={`text-[11px] font-semibold italic text-[#8A6A12] ${className}`}>Draft wording for practitioner review · editable</p>;
}

export type PatientRow = { patient: Patient; summary: PatientSummary; priority: number };

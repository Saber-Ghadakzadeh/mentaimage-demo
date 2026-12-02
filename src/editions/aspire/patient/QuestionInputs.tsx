// Large, touch-friendly answer controls for the ND monitoring check-in.
import { Check, Minus, Plus, X } from "lucide-react";

const focusRing = "focus:outline-none focus-visible:ring-4 focus-visible:ring-[#17A7A3]/30";

export function ScaleInput({ value, min, max, lowLabel, highLabel, onChange, label }: {
  value?: number; min: number; max: number; lowLabel?: string; highLabel?: string; onChange: (v: number) => void; label: string;
}) {
  const nums = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  return (
    <div>
      <div className="grid grid-cols-6 gap-2" role="radiogroup" aria-label={label}>
        {nums.map((n) => (
          <button key={n} type="button" role="radio" aria-checked={value === n} onClick={() => onChange(n)}
            className={`h-14 rounded-2xl border text-xl font-bold transition ${focusRing} ${value === n ? "border-[#17A7A3] bg-[#17A7A3] text-white shadow-md" : "border-[#123F52]/15 bg-white text-[#123F52] hover:border-[#17A7A3]/60"}`}>
            {n}
          </button>
        ))}
      </div>
      {(lowLabel || highLabel) && (
        <div className="mt-3 flex justify-between gap-4 text-sm font-semibold text-[#5E767E]">
          <span>{min} = {lowLabel}</span>
          <span className="text-right">{max} = {highLabel}</span>
        </div>
      )}
    </div>
  );
}

export function NumberInput({ value, min, max, step, unit, onChange, label }: {
  value: number; min: number; max: number; step: number; unit?: string; onChange: (v: number) => void; label: string;
}) {
  const set = (v: number) => onChange(Math.min(max, Math.max(min, Math.round(v / step) * step)));
  const btn = `grid size-16 place-items-center rounded-2xl border border-[#123F52]/15 bg-white text-[#123F52] transition hover:border-[#17A7A3]/60 disabled:opacity-30 ${focusRing}`;
  return (
    <div className="flex items-center justify-center gap-5">
      <button type="button" className={btn} onClick={() => set(value - step)} disabled={value <= min} aria-label={`Decrease ${label}`}><Minus className="size-7" /></button>
      <p className="min-w-[7rem] text-center" aria-live="polite">
        <span className="font-display text-5xl font-semibold text-[#123F52]">{value}</span>
        {unit && <span className="ml-1 text-xl font-semibold text-[#5E767E]">{unit === "h" ? "hours" : unit}</span>}
      </p>
      <button type="button" className={btn} onClick={() => set(value + step)} disabled={value >= max} aria-label={`Increase ${label}`}><Plus className="size-7" /></button>
    </div>
  );
}

export function YesNoInput({ value, onChange, label, yesLabel = "Yes", noLabel = "No" }: {
  value?: boolean; onChange: (v: boolean) => void; label: string; yesLabel?: string; noLabel?: string;
}) {
  return (
    <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label={label}>
      {([[true, yesLabel, Check], [false, noLabel, X]] as const).map(([v, text, Icon]) => (
        <button key={String(v)} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)}
          className={`inline-flex min-h-16 items-center justify-center gap-2 rounded-2xl border text-lg font-bold transition ${focusRing} ${value === v
            ? v ? "border-[#17A7A3] bg-[#17A7A3] text-white" : "border-[#123F52] bg-[#123F52] text-white"
            : "border-[#123F52]/15 bg-white text-[#123F52] hover:border-[#17A7A3]/60"}`}>
          <Icon className="size-5" /> {text}
        </button>
      ))}
    </div>
  );
}

export function TextInput({ value, onChange, label, placeholder = "Type here (optional)" }: {
  value?: string; onChange: (v: string) => void; label: string; placeholder?: string;
}) {
  return (
    <textarea value={value ?? ""} onChange={(e) => onChange(e.target.value)} rows={5} aria-label={label} placeholder={placeholder}
      className={`w-full rounded-2xl border border-[#123F52]/15 bg-white p-4 text-lg leading-relaxed text-[#20343C] placeholder:text-[#9AABAF] ${focusRing}`} />
  );
}

export function ChoiceChips({ options, value, onChange, label }: { options: string[]; value?: string; onChange: (v: string) => void; label: string }) {
  return (
    <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o} type="button" role="radio" aria-checked={value === o} onClick={() => onChange(o)}
          className={`min-h-14 rounded-2xl border px-3 text-base font-bold transition ${focusRing} ${value === o ? "border-[#17A7A3] bg-[#17A7A3] text-white" : "border-[#123F52]/15 bg-white text-[#123F52] hover:border-[#17A7A3]/60"}`}>
          {o}
        </button>
      ))}
    </div>
  );
}

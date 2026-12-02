// "Since last visit" compact summary, first thing the practitioner reads.
import type { PatientSummary } from "../summary";
import { Card, Eyebrow, formatDate, TONE_CLASS } from "../ui";

const DOT = { good: "bg-[#1E8A5A]", neutral: "bg-[#C99A1E]", bad: "bg-[#B64A3C]", muted: "bg-[#B5C2C5]" } as const;

export function SinceLastVisitCard({ summary, presentingLabel }: { summary: PatientSummary; presentingLabel: string }) {
  return (
    <Card>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <Eyebrow>{summary.period.label}</Eyebrow>
        <p className="text-[11px] text-[#7C8E93]">{formatDate(summary.period.start)} to {formatDate(summary.period.end)} · patient-reported</p>
      </div>
      <ul className="mt-3 grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
        {summary.lines.map((line) => (
          <li key={line.label} className="flex items-center justify-between gap-3 border-b border-[#123F52]/5 py-1.5">
            <span className="flex items-center gap-2 text-sm text-[#20343C]">
              <span className={`size-2 rounded-full ${DOT[line.tone]}`} aria-hidden />
              {line.label}
              {line.label === presentingLabel && <span className="rounded bg-[#123F52]/5 px-1.5 text-[10px] font-bold uppercase tracking-wide text-[#5E767E]">Presenting</span>}
            </span>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${TONE_CLASS[line.tone]}`}>{line.value}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[11px] text-[#7C8E93]">
        Deterministic comparison of self-reported check-ins. Not a diagnosis, and it does not indicate what caused any change.
      </p>
    </Card>
  );
}

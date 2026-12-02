// Cross-symptom observation and patient-reported unexpected changes. Observation only.
import { Sparkles } from "lucide-react";
import type { PatientSummary } from "../summary";
import { formatDate } from "../ui";

export function CrossSymptomCallout({ summary }: { summary: PatientSummary }) {
  const cs = summary.crossSymptom;
  const quotes = summary.unexpectedChanges;
  if (!cs && !quotes.length) return null;
  return (
    <section className="rounded-2xl border border-[#17A7A3]/30 bg-[#E7F7F1] p-5">
      {cs && (
        <div className="flex gap-3">
          <Sparkles className="mt-0.5 size-5 shrink-0 text-[#118985]" aria-hidden />
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#118985]">Cross-symptom change summary</p>
            <h3 className="font-display mt-1 text-lg font-semibold text-[#123F52]">{cs.headline}</h3>
            <p className="mt-1 text-sm text-[#2F4F58]">{cs.detail}</p>
            <p className="mt-2 inline-block rounded-md bg-white/70 px-2 py-0.5 text-xs font-bold text-[#123F52]">Observation only · does not indicate cause.</p>
          </div>
        </div>
      )}
      {quotes.length > 0 && (
        <div className={cs ? "mt-4 border-t border-[#17A7A3]/20 pt-3" : ""}>
          <p className="text-xs font-bold text-[#123F52]">Patient-reported unexpected changes</p>
          <ul className="mt-2 space-y-2">
            {quotes.map((c) => (
              <li key={c.id} className="rounded-xl bg-white/80 px-3 py-2 text-sm text-[#20343C]">
                <span className="mr-2 text-[11px] font-bold text-[#5E767E]">{formatDate(c.date)}</span>
                <q className="italic">{c.unexpectedChange}</q>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

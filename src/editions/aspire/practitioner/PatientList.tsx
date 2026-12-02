// Compact, priority-sorted patient list (desktop) and select (tablet/phone).
import type { PatientSummary } from "../summary";
import type { Patient } from "../types";
import { formatDate, Pill } from "../ui";

export type PatientRow = { patient: Patient; summary: PatientSummary; priority: number };

function chips(s: PatientSummary) {
  const out: Array<{ text: string; tone: "bad" | "good" | "neutral" | "muted" }> = [];
  if (s.openConcerns.length) out.push({ text: `${s.openConcerns.length} concern${s.openConcerns.length > 1 ? "s" : ""} to review`, tone: "bad" });
  if (s.crossSymptom) out.push({ text: "Cross-symptom change", tone: "good" });
  const declines = s.measures.filter((m) => m.category === "declined" || m.category === "declined_markedly").length;
  if (declines) out.push({ text: `${declines} decline${declines > 1 ? "s" : ""}`, tone: "neutral" });
  if (s.missedDates.length) out.push({ text: `${s.missedDates.length} missed`, tone: "muted" });
  return out;
}

export function PatientList({ rows, selectedId, onSelect, title }: { rows: PatientRow[]; selectedId: string | null; onSelect: (id: string) => void; title: string }) {
  return (
    <>
      {/* Tablet / phone: dropdown above the details */}
      <div className="lg:hidden">
        <label htmlFor="patient-select" className="mb-1 block text-xs font-semibold text-[#5E767E]">{title} (sorted by review priority)</label>
        <select id="patient-select" value={selectedId ?? ""} onChange={(e) => onSelect(e.target.value)}
          className="w-full rounded-xl border border-[#123F52]/15 bg-white px-3 py-2.5 text-sm font-semibold text-[#123F52]">
          {rows.map(({ patient, summary }) => (
            <option key={patient.id} value={patient.id}>
              {patient.name} · {patient.presentingConcern}{summary.openConcerns.length ? ` · ${summary.openConcerns.length} to review` : ""}{summary.crossSymptom ? " · cross-symptom" : ""}
            </option>
          ))}
        </select>
      </div>

      {/* Desktop: compact list */}
      <aside className="hidden lg:block">
        <div className="sticky top-20 overflow-hidden rounded-2xl border border-[#123F52]/10 bg-white">
          <div className="border-b border-[#123F52]/10 px-4 py-3">
            <p className="font-display text-base font-semibold text-[#123F52]">{title}</p>
            <p className="text-[11px] text-[#7C8E93]">Sorted by review priority · {rows.length} total</p>
          </div>
          <ul className="max-h-[calc(100vh-180px)] overflow-y-auto">
            {rows.map(({ patient, summary }) => {
              const active = patient.id === selectedId;
              return (
                <li key={patient.id}>
                  <button onClick={() => onSelect(patient.id)} aria-current={active ? "true" : undefined}
                    className={`w-full border-b border-l-4 border-b-[#123F52]/5 px-4 py-3 text-left transition ${active ? "border-l-[#17A7A3] bg-[#E7F7F1]" : "border-l-transparent hover:bg-[#F5F8F6]"}`}>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-sm font-bold text-[#123F52]">{patient.name}</span>
                      <span className="shrink-0 text-[10px] text-[#7C8E93]">{summary.lastCheckInDate ? `Last ${formatDate(summary.lastCheckInDate)}` : "No check-ins"}</span>
                    </div>
                    <p className="truncate text-xs text-[#5E767E]">{patient.presentingConcern}</p>
                    {chips(summary).length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {chips(summary).map((c) => <Pill key={c.text} tone={c.tone} className="!px-2 !py-0.5 !text-[10px]">{c.text}</Pill>)}
                      </div>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </aside>
    </>
  );
}

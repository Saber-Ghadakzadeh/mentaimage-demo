// "View data behind this summary": every row the summary used, computed from the store.
import { useState } from "react";
import { Check, ChevronDown, Minus, X } from "lucide-react";
import { SUMMARY_MEASURES } from "../config";
import { measureLabel, useAspire } from "../store";
import type { PatientSummary } from "../summary";
import type { Patient } from "../types";
import { Card, formatDate } from "../ui";

export function EvidenceTable({ patient, summary, defaultOpen }: { patient: Patient; summary: PatientSummary; defaultOpen: boolean }) {
  const { state } = useAspire();
  const [openOverride, setOpen] = useState<boolean | null>(null);
  const open = openOverride ?? defaultOpen;

  const baselineIds = new Set(summary.measures.flatMap((m) => m.baselineIds));
  const recentIds = new Set(summary.measures.flatMap((m) => m.recentIds));
  const byId = new Map(state.checkIns.map((c) => [c.id, c]));
  const rows = [...new Set([...baselineIds, ...summary.evidence.map((c) => c.id)])]
    .map((id) => byId.get(id)!)
    .filter(Boolean)
    .sort((a, b) => a.date.localeCompare(b.date));
  const tracked = (state.carePlans[patient.id] ?? []).filter((i) => i.trackAdherence);
  const program = state.programs.find((p) => p.patientId === patient.id);

  return (
    <Card className="!p-0">
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left">
        <span>
          <span className="font-display block text-base font-semibold text-[#123F52]">View data behind this summary</span>
          <span className="text-xs text-[#7C8E93]">{rows.length} check-ins · baseline rows in blue, recent rows in green</span>
        </span>
        <ChevronDown className={`size-5 shrink-0 text-[#5E767E] transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="border-t border-[#123F52]/10 px-5 pb-5 pt-3">
          <p className="mb-3 text-xs text-[#5E767E]">
            Rule: baseline = mean of up to 3 completed check-ins in the 10 days up to the period start (else the first 2 in the period); recent = mean of the last 3 in the period; a change of 0.75 to 2.5 points (0.4 to 1.2 h for sleep hours) is "modest", 2.5 or more (1.2 h) is "marked", in the better or worse direction.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead className="text-[10px] uppercase tracking-wide text-[#7C8E93]">
                <tr className="border-b border-[#123F52]/10">
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">Used as</th>
                  {SUMMARY_MEASURES.map((id) => <th key={id} className="py-2 pr-3">{measureLabel(state, id)}</th>)}
                  {tracked.map((i) => <th key={i.id} className="py-2 pr-3">{i.title}</th>)}
                  <th className="py-2">Notes</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => {
                  const role = baselineIds.has(c.id) ? "Baseline" : recentIds.has(c.id) ? "Recent" : "";
                  const notes = [
                    c.concern && `Concern: ${c.concern}`,
                    c.unexpectedChange && `Unexpected change: ${c.unexpectedChange}`,
                    c.reflection && `Reflection: ${c.reflection}`,
                    ...Object.entries(c.followUpAnswers ?? {}).map(([fid, a]) => `Follow-up (${program?.followUps.find((f) => f.id === fid)?.text ?? fid}): ${a}`),
                  ].filter(Boolean);
                  return (
                    <tr key={c.id} className={`border-b border-[#123F52]/5 align-top ${role === "Baseline" ? "bg-[#EEF3FB]" : role === "Recent" ? "bg-[#E5F5EC]/60" : ""}`}>
                      <td className="whitespace-nowrap py-1.5 pr-3 font-semibold text-[#123F52]">{formatDate(c.date)}{c.date <= summary.period.start ? " (before)" : ""}</td>
                      <td className="py-1.5 pr-3 text-[#5E767E]">{role || "-"}</td>
                      {SUMMARY_MEASURES.map((id) => {
                        const m = summary.measures.find((x) => x.measureId === id);
                        const used = m?.baselineIds.includes(c.id) || m?.recentIds.includes(c.id);
                        return <td key={id} className={`py-1.5 pr-3 tabular-nums ${used ? "font-bold text-[#123F52]" : "text-[#7C8E93]"}`}>{c.values[id] ?? "-"}</td>;
                      })}
                      {tracked.map((i) => (
                        <td key={i.id} className="py-1.5 pr-3">
                          {!(i.id in c.adherence) ? <Minus className="size-3.5 text-[#B5C2C5]" aria-label="not logged" />
                            : c.adherence[i.id] ? <Check className="size-3.5 text-[#1E8A5A]" aria-label="taken" />
                            : <X className="size-3.5 text-[#B64A3C]" aria-label="not taken" />}
                        </td>
                      ))}
                      <td className="max-w-[280px] py-1.5 text-[#5E767E]">{notes.length ? notes.map((n) => <p key={n as string}>{n}</p>) : "-"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-[10px] text-[#9AAAB0]">Bold values were used in the baseline or recent mean for that measure. Missed check-ins are not shown here; see the completion timeline above.</p>
        </div>
      )}
    </Card>
  );
}

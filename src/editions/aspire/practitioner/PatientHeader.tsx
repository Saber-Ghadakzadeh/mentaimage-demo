// Patient review header and PulseKey weekly reflection counts (no interpretation).
import { AudioLines, PenLine } from "lucide-react";
import { DEMO_TODAY, FREQUENCY_LABEL } from "../config";
import { selectProgram, term, useAspire } from "../store";
import { patientCheckIns, PERIOD_LABEL, type PatientSummary, type PeriodKey } from "../summary";
import type { Patient } from "../types";
import { Card, formatDate, Pill } from "../ui";
import { PERIOD_KEYS, Segmented } from "./shared";

export function PatientHeader({ patient, summary, period, onPeriod }: { patient: Patient; summary: PatientSummary; period: PeriodKey; onPeriod: (k: PeriodKey) => void }) {
  const { state } = useAspire();
  const program = selectProgram(state, patient.id);
  const visit = term(state, "visit", "Visit").toLowerCase();
  const fmt = (d: string) => formatDate(d, { month: "short", day: "numeric", year: "numeric" });
  return (
    <Card>
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0">
          <h2 className="font-display text-2xl font-semibold text-[#123F52]">{patient.name}</h2>
          <p className="text-sm text-[#5E767E]">{patient.age} y · Presenting concern: <span className="font-semibold text-[#123F52]">{patient.presentingConcern}</span></p>
          <p className="mt-1 text-xs text-[#5E767E]">
            Last {visit} {fmt(patient.lastVisit)} · Next {visit} {fmt(patient.nextVisit)}
            {program && <> · {program.name} · {FREQUENCY_LABEL[program.frequency]} check-ins</>}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Pill>Tech comfort: {patient.techComfort}</Pill>
            <Pill>Engagement: {patient.engagement}</Pill>
            {summary.nextCheckInDate && <Pill>Next check-in {summary.nextCheckInDate === DEMO_TODAY ? "today" : formatDate(summary.nextCheckInDate)}</Pill>}
          </div>
        </div>
        <Segmented ariaLabel="Review period" value={period} onChange={onPeriod} options={PERIOD_KEYS.map((k) => ({ value: k, label: PERIOD_LABEL[k] }))} />
      </div>
    </Card>
  );
}

export function PulseKeyCard({ patient, summary }: { patient: Patient; summary: PatientSummary }) {
  const { state } = useAspire();
  const program = selectProgram(state, patient.id);
  const weekly = patientCheckIns(state, patient.id).filter((c) => c.pulseKey && c.date > summary.period.start && c.date <= DEMO_TODAY);
  const voice = weekly.reduce((s, c) => s + (c.pulseKey?.voice ?? 0), 0);
  const drawing = weekly.reduce((s, c) => s + (c.pulseKey?.drawing ?? 0), 0);
  return (
    <Card>
      <p className="font-display text-base font-semibold text-[#123F52]">PulseKey weekly reflection</p>
      {!program?.pulseKeyWeekly && <p className="mt-1 text-xs text-[#7C8E93]">Turned off in this program.</p>}
      {weekly.length === 0 ? <p className="mt-2 text-xs text-[#9AAAB0]">No weekly reflections in this period.</p> : (
        <>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-[#F5F8F6] p-2"><p className="font-display text-xl font-semibold text-[#123F52]">{weekly.length}</p><p className="text-[10px] text-[#7C8E93]">weeks completed</p></div>
            <div className="rounded-xl bg-[#F5F8F6] p-2"><AudioLines className="mx-auto size-4 text-[#17A7A3]" /><p className="font-semibold text-[#123F52]">{voice}</p><p className="text-[10px] text-[#7C8E93]">voice prompts</p></div>
            <div className="rounded-xl bg-[#F5F8F6] p-2"><PenLine className="mx-auto size-4 text-[#17A7A3]" /><p className="font-semibold text-[#123F52]">{drawing}</p><p className="text-[10px] text-[#7C8E93]">drawings</p></div>
          </div>
          <p className="mt-2 text-xs text-[#5E767E]">Self-rated stress (0-10): {weekly.map((c) => `${formatDate(c.date)}: ${c.pulseKey!.stress}`).join(" · ")}</p>
        </>
      )}
      <p className="mt-2 text-[10px] text-[#9AAAB0]">Counts only. Recordings and drawings are not interpreted in this demo.</p>
    </Card>
  );
}

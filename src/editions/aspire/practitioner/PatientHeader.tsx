// Patient review header and daily PulseKey check-in counts (counts only in this demo).
import { useState } from "react";
import { AudioLines, PenLine, Trash2 } from "lucide-react";
import { DEMO_TODAY, FREQUENCY_LABEL, VALIDATION_INSTRUMENTS, type ValidationInstrumentId } from "../config";
import { selectProgram, term, useAspire } from "../store";
import { patientCheckIns, PERIOD_LABEL, pulseKeyStatus, type PatientSummary, type PeriodKey } from "../summary";
import type { Patient } from "../types";
import { Card, formatDate, Pill } from "../ui";
import { inputClass, labelClass, PERIOD_KEYS, Segmented } from "./shared";
import { InfoButton } from "../../../app/components/InfoPopup";
import { ASPIRE_INFO } from "../info";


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
      <p className="font-display flex items-center gap-2 text-base font-semibold text-[#123F52]">Daily PulseKey check-in <InfoButton info={ASPIRE_INFO.pulseKeyCheckIn} /></p>
      {weekly.length === 0 ? <p className="mt-2 text-xs text-[#9AAAB0]">No PulseKey check-ins in this period.</p> : (
        <>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-[#F5F8F6] p-2"><p className="font-display text-xl font-semibold text-[#123F52]">{weekly.length}</p><p className="text-[10px] text-[#7C8E93]">days completed</p></div>
            <div className="rounded-xl bg-[#F5F8F6] p-2"><AudioLines className="mx-auto size-4 text-[#17A7A3]" /><p className="font-semibold text-[#123F52]">{voice}</p><p className="text-[10px] text-[#7C8E93]">voice prompts</p></div>
            <div className="rounded-xl bg-[#F5F8F6] p-2"><PenLine className="mx-auto size-4 text-[#17A7A3]" /><p className="font-semibold text-[#123F52]">{drawing}</p><p className="text-[10px] text-[#7C8E93]">drawings</p></div>
          </div>
          <p className="mt-2 text-xs text-[#5E767E]">Self-rated stress (0-10): {weekly.map((c) => `${formatDate(c.date)}: ${c.pulseKey!.stress}`).join(" · ")}</p>
        </>
      )}
      <WeeklyMinimum patientId={patient.id} />
      <p className="mt-2 text-[10px] text-[#9AAAB0]">Counts only in this demo. In PulseKey, patients draw freely with Monai, mentAImage's AI wellness companion, which offers an AI reflection on the drawing. You see it as context. It is not a diagnosis, and all clinical decisions are yours.</p>
      <ValidationScores patient={patient} />
    </Card>
  );
}

function WeeklyMinimum({ patientId }: { patientId: string }) {
  const { state } = useAspire();
  const pk = pulseKeyStatus(state, patientId);
  return (
    <p className={`mt-3 rounded-xl px-3 py-2 text-xs font-semibold ${pk.overdue ? "bg-[#FBE9E6] text-[#A03E31]" : "bg-[#E5F5EC] text-[#1E6F4A]"}`}>
      Weekly minimum: {pk.lastDate ? `last done ${formatDate(pk.lastDate)}` : "not done yet"} · {pk.overdue ? "due now (asked first at the next check-in)" : `next due by ${formatDate(pk.dueBy)}`}
    </p>
  );
}

/** In-visit validated questionnaire scores, shown next to the nearest PulseKey self-rated stress. */
function ValidationScores({ patient }: { patient: Patient }) {
  const { state, dispatch } = useAspire();
  const [instrument, setInstrument] = useState<ValidationInstrumentId>("pss10");
  const [score, setScore] = useState("");
  const meta = VALIDATION_INSTRUMENTS.find((i) => i.id === instrument)!;
  const rows = state.validations.filter((v) => v.patientId === patient.id).sort((a, b) => b.date.localeCompare(a.date));
  const pkRows = patientCheckIns(state, patient.id).filter((c) => c.pulseKey);
  const nearestPulseKey = (date: string) => {
    const before = pkRows.filter((c) => c.date <= date);
    return before.length ? before[before.length - 1] : undefined;
  };
  const n = Number(score);
  const valid = score.trim() !== "" && Number.isFinite(n) && n >= meta.min && n <= meta.max;
  return (
    <div className="mt-4 border-t border-[#123F52]/10 pt-4">
      <p className="font-display flex items-center gap-2 text-base font-semibold text-[#123F52]">Score check at visit <InfoButton info={ASPIRE_INFO.scoreCheck} /></p>
      <p className="mt-1 text-xs text-[#5E767E]">Record a validated questionnaire completed during the visit, to compare with PulseKey over time. For score validation only, not used to diagnose.</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_110px_auto] sm:items-end">
        <div>
          <label className={labelClass} htmlFor={`vi-${patient.id}`}>Questionnaire</label>
          <select id={`vi-${patient.id}`} className={inputClass} value={instrument} onChange={(e) => setInstrument(e.target.value as ValidationInstrumentId)}>
            {VALIDATION_INSTRUMENTS.map((i) => <option key={i.id} value={i.id}>{i.label}</option>)}
          </select>
        </div>
        <div>
          <label className={labelClass} htmlFor={`vs-${patient.id}`}>Score ({meta.min}-{meta.max})</label>
          <input id={`vs-${patient.id}`} inputMode="numeric" className={inputClass} value={score} onChange={(e) => setScore(e.target.value)} />
        </div>
        <button type="button" disabled={!valid}
          onClick={() => { dispatch({ type: "recordValidation", patientId: patient.id, instrument, score: n, date: DEMO_TODAY, recordedBy: patient.practitionerId }); setScore(""); }}
          className="min-h-10 rounded-xl bg-[#123F52] px-4 text-sm font-bold text-white disabled:opacity-40">Save score</button>
      </div>
      {rows.length > 0 && (
        <ul className="mt-3 divide-y divide-[#123F52]/8 text-sm">
          {rows.map((v) => {
            const m = VALIDATION_INSTRUMENTS.find((i) => i.id === v.instrument)!;
            const pk = nearestPulseKey(v.date);
            return (
              <li key={v.id} className="flex items-center justify-between gap-3 py-2">
                <span><span className="font-semibold text-[#123F52]">{formatDate(v.date)} · {m.label.split(" (")[0]} {v.score}/{m.max}</span>
                  <span className="block text-xs text-[#7C8E93]">{pk ? `PulseKey self-rated stress ${pk.pulseKey!.stress}/10 on ${formatDate(pk.date)}` : "No PulseKey check-in before this visit"}</span></span>
                <button type="button" aria-label="Remove score" onClick={() => dispatch({ type: "removeValidation", id: v.id })} className="grid size-8 place-items-center rounded-lg text-[#A03E31] hover:bg-[#FBE9E6]"><Trash2 className="size-4" /></button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

// "Remind me to ask": follow-up prompts added to the patient's check-in on the due date.
import { useState } from "react";
import { BellRing, Trash2 } from "lucide-react";
import { DEMO_TODAY, SUMMARY_MEASURES } from "../config";
import { addDays } from "../seed";
import { measureLabel, selectProgram, useAspire } from "../store";
import type { PatientSummary } from "../summary";
import type { MeasureId } from "../types";
import { Button, Card, EmptyState, formatDate, Pill } from "../ui";
import { inputClass, labelClass, SectionTitle } from "./shared";

export function FollowUpsPanel({ patientId, summary, practitionerId }: { patientId: string; summary: PatientSummary; practitionerId: string }) {
  const { state, dispatch } = useAspire();
  const program = selectProgram(state, patientId);
  const [text, setText] = useState("");
  const [due, setDue] = useState(addDays(DEMO_TODAY, 14));
  const [measure, setMeasure] = useState<MeasureId | "">("");

  // Deterministic suggestions from measures that changed outside the presenting concern.
  const suggestions = (summary.crossSymptom?.measures ?? []).map((id) => ({
    id, text: `Have you noticed any change in your ${measureLabel(state, id).toLowerCase()} since your last visit?`,
  }));
  const followUps = [...(program?.followUps ?? [])].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const scheduled = followUps.filter((f) => f.status === "scheduled");
  const answered = followUps.filter((f) => f.status === "answered");

  const add = () => {
    if (!text.trim() || !program) return;
    dispatch({ type: "addFollowUp", patientId, followUp: { text: text.trim(), dueDate: due, measureId: measure || undefined, createdBy: practitionerId } });
    setText(""); setMeasure("");
  };

  return (
    <Card>
      <SectionTitle>Remind me to ask</SectionTitle>
      <p className="-mt-2 mb-3 text-[11px] text-[#7C8E93]">Replaces writing yourself a note: the question is added to the patient's check-in on the due date.</p>
      <div className="space-y-3">
        <div>
          <label className={labelClass} htmlFor="fu-text">Question for the patient</label>
          <input id="fu-text" className={inputClass} value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Check in on energy: has it changed since starting the plan?" />
          {suggestions.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {suggestions.map((s) => (
                <button key={s.id} onClick={() => { setText(s.text); setMeasure(s.id); }} className="rounded-full border border-[#17A7A3]/30 px-2.5 py-0.5 text-[11px] font-semibold text-[#118985] hover:bg-[#E7F7F1]">
                  + Ask about {measureLabel(state, s.id).toLowerCase()}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="grid gap-3">
          <div>
            <label className={labelClass} htmlFor="fu-due">Due</label>
            <div className="flex gap-1">
              {[7, 14].map((d) => (
                <button key={d} onClick={() => setDue(addDays(DEMO_TODAY, d))}
                  className={`rounded-lg px-2.5 text-xs font-bold ${due === addDays(DEMO_TODAY, d) ? "bg-[#123F52] text-white" : "bg-[#EEF4F2] text-[#4B6A73]"}`}>
                  In {d === 7 ? "1 week" : "2 weeks"}
                </button>
              ))}
              <input id="fu-due" type="date" min={DEMO_TODAY} className={`${inputClass} !py-1.5`} value={due} onChange={(e) => e.target.value && setDue(e.target.value)} />
            </div>
          </div>
          <div>
            <label className={labelClass} htmlFor="fu-measure">Linked measure (optional)</label>
            <select id="fu-measure" className={inputClass} value={measure} onChange={(e) => setMeasure(e.target.value as MeasureId | "")}>
              <option value="">None</option>
              {SUMMARY_MEASURES.map((id) => <option key={id} value={id}>{measureLabel(state, id)}</option>)}
            </select>
          </div>
        </div>
        <div className="flex justify-end"><Button onClick={add} disabled={!text.trim() || !program}><BellRing className="size-4" /> Schedule question</Button></div>
      </div>

      <div className="mt-4 border-t border-[#123F52]/10 pt-3">
        {followUps.length === 0 && <EmptyState>No follow-up questions scheduled.</EmptyState>}
        <ul className="space-y-2">
          {scheduled.map((f) => (
            <li key={f.id} className="flex items-start justify-between gap-2 text-sm">
              <div>
                <p className="text-[#20343C]">{f.text}</p>
                <p className="text-[11px] text-[#7C8E93]">
                  <Pill tone={f.dueDate <= DEMO_TODAY ? "neutral" : "muted"} className="!px-2 !py-0 !text-[10px]">{f.dueDate <= DEMO_TODAY ? "In today's check-in" : `Due ${formatDate(f.dueDate)}`}</Pill>
                  {f.measureId ? ` · linked to ${measureLabel(state, f.measureId)}` : ""}
                </p>
              </div>
              <button title="Remove" onClick={() => dispatch({ type: "removeFollowUp", patientId, followUpId: f.id })} className="rounded-lg p-1.5 text-[#A03E31] hover:bg-[#FBE9E6]"><Trash2 className="size-3.5" /></button>
            </li>
          ))}
          {answered.map((f) => (
            <li key={f.id} className="rounded-xl bg-[#E5F5EC]/60 px-3 py-2 text-sm">
              <p className="text-[11px] font-bold text-[#1E6F4A]">Answered · asked {formatDate(f.dueDate)}</p>
              <p className="text-[#5E767E]">{f.text}</p>
              <p className="mt-0.5 italic text-[#20343C]">"{f.answer}"</p>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}

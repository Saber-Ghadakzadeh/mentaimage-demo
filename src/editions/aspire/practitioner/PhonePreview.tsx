// Live phone mock showing how the enabled questions appear to the patient.
import { AudioLines, PenLine } from "lucide-react";
import { FREQUENCY_LABEL, MEASURES } from "../config";
import type { Frequency, ProgramQuestion } from "../types";

export function PhonePreview({ questions, frequency, pulseKeyWeekly, patientFirstName }: {
  questions: ProgramQuestion[]; frequency: Frequency; pulseKeyWeekly: boolean; patientFirstName: string;
}) {
  const enabled = questions.filter((q) => q.enabled);
  return (
    <div className="mx-auto w-full max-w-[300px]">
      <p className="mb-2 text-center text-xs font-bold text-[#5E767E]">Patient preview</p>
      <div className="rounded-[2rem] border-[6px] border-[#123F52] bg-[#123F52] shadow-lg">
        <div className="h-[540px] overflow-y-auto rounded-[1.6rem] bg-[#F5F8F6] px-3 pb-4 pt-5">
          <p className="text-[10px] font-bold uppercase tracking-widest text-[#17A7A3]">{FREQUENCY_LABEL[frequency]} check-in</p>
          <p className="font-display text-base font-semibold text-[#123F52]">Hi {patientFirstName}, how have things been?</p>
          <p className="text-[10px] text-[#7C8E93]">{enabled.length} questions · about {Math.max(1, Math.round(enabled.length * 0.25))} min</p>
          <div className="mt-3 space-y-2">
            {enabled.map((q) => <PreviewQuestion key={q.id} q={q} />)}
            {enabled.length === 0 && <p className="rounded-xl bg-white p-3 text-center text-[11px] text-[#9AAAB0]">No questions enabled.</p>}
            {pulseKeyWeekly && (
              <div className="rounded-xl border border-[#17A7A3]/30 bg-[#E7F7F1] p-2.5">
                <p className="text-[11px] font-bold text-[#123F52]">Weekly PulseKey reflection</p>
                <div className="mt-1.5 flex gap-1.5 text-[10px] font-semibold text-[#118985]">
                  <span className="flex items-center gap-1 rounded-lg bg-white px-2 py-1"><AudioLines className="size-3" /> Voice</span>
                  <span className="flex items-center gap-1 rounded-lg bg-white px-2 py-1"><PenLine className="size-3" /> Drawing</span>
                </div>
              </div>
            )}
            <div className="rounded-xl bg-[#123F52] py-2 text-center text-[11px] font-bold text-white">Submit check-in</div>
          </div>
        </div>
      </div>
      <p className="mt-2 text-center text-[10px] text-[#9AAAB0]">Follow-up questions appear on their due date.</p>
    </div>
  );
}

function PreviewQuestion({ q }: { q: ProgramQuestion }) {
  const m = q.measureId ? MEASURES[q.measureId] : undefined;
  return (
    <div className="rounded-xl bg-white p-2.5 shadow-[0_1px_2px_rgba(18,63,82,0.05)]">
      <p className="text-[11px] font-semibold leading-snug text-[#123F52]">{q.text || <span className="text-[#B5C2C5]">(empty question)</span>}</p>
      {q.type === "scale" && (
        <>
          <div className="mt-1.5 flex justify-between gap-0.5">
            {Array.from({ length: (q.max ?? 10) - (q.min ?? 0) + 1 }, (_, i) => (
              <span key={i} className="flex size-[18px] items-center justify-center rounded-full border border-[#123F52]/15 text-[8px] text-[#5E767E]">{(q.min ?? 0) + i}</span>
            ))}
          </div>
          {m?.lowLabel && <div className="mt-0.5 flex justify-between text-[8px] text-[#9AAAB0]"><span>{m.lowLabel}</span><span>{m.highLabel}</span></div>}
        </>
      )}
      {q.type === "yesno" && (
        <div className="mt-1.5 flex gap-1.5">{["Yes", "No"].map((t) => <span key={t} className="flex-1 rounded-lg border border-[#123F52]/15 py-1 text-center text-[10px] font-semibold text-[#123F52]">{t}</span>)}</div>
      )}
      {q.type === "number" && <div className="mt-1.5 w-20 rounded-lg border border-[#123F52]/15 px-2 py-1 text-[10px] text-[#9AAAB0]">0{q.unit ? ` ${q.unit}` : ""}</div>}
      {q.type === "text" && <div className="mt-1.5 h-8 rounded-lg border border-[#123F52]/15 bg-[#F5F8F6]" />}
    </div>
  );
}

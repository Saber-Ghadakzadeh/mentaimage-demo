// Editable draft of one patient's monitoring program. Saved to the store with updateProgram.
import { useMemo, useState } from "react";
import { Save, Trash2, Undo2 } from "lucide-react";
import { FREQUENCY_LABEL, PROGRAM_TEMPLATES, QUESTION_LIBRARY } from "../config";
import { measureQuestion, selectProgram, useAspire } from "../store";
import type { Frequency, Patient, Program, ProgramQuestion } from "../types";
import { Button, Card, formatDate } from "../ui";
import { CustomQuestionForm, TYPE_LABEL } from "./CustomQuestionForm";
import { PhonePreview } from "./PhonePreview";
import { DraftWordingNote, inputClass, labelClass, SectionTitle, Segmented, Toggle } from "./shared";

const FREQS: Frequency[] = ["daily", "every_3_days", "weekly"];
const CATEGORY_ORDER: ProgramQuestion["category"][] = ["Sleep", "Energy", "Digestion", "Mood & stress", "Adherence", "Tolerability", "Reflection", "Custom"];

export function ProgramEditor({ patient, program }: { patient: Patient; program: Program }) {
  const { state, dispatch } = useAspire();
  const initial = useMemo<Program>(() => ({
    ...program,
    questions: program.questions.map((q) => (q.measureId ? { ...q, text: measureQuestion(state, q.measureId) } : q)),
  }), [program, state]);
  const [draft, setDraft] = useState<Program>(initial);
  const [saved, setSaved] = useState(false);
  const dirty = JSON.stringify({ ...draft, followUps: [], updatedAt: "" }) !== JSON.stringify({ ...initial, followUps: [], updatedAt: "" });

  const set = (patch: Partial<Program>) => { setDraft((d) => ({ ...d, ...patch })); setSaved(false); };
  const setQ = (id: string, patch: Partial<ProgramQuestion>) => set({ questions: draft.questions.map((q) => (q.id === id ? { ...q, ...patch } : q)) });

  const applyTemplate = (tplId: string) => {
    const tpl = PROGRAM_TEMPLATES.find((t) => t.id === tplId);
    if (!tpl) return;
    const library = QUESTION_LIBRARY.map((q) => {
      const current = draft.questions.find((d) => d.id === q.id);
      return { ...(current ?? q), enabled: tpl.questionIds.includes(q.id) };
    });
    set({ templateId: tpl.id, name: tpl.name, frequency: tpl.frequency, questions: [...library, ...draft.questions.filter((q) => q.custom)] });
  };

  const save = () => {
    draft.questions.forEach((q) => {
      if (q.measureId && q.text.trim() && q.text !== measureQuestion(state, q.measureId)) {
        dispatch({ type: "setMeasureWording", measureId: q.measureId, question: q.text.trim() });
      }
    });
    // Keep follow-ups from the store so prompts added elsewhere are never overwritten.
    const current = selectProgram(state, patient.id);
    dispatch({ type: "updateProgram", program: { ...draft, followUps: current?.followUps ?? draft.followUps } });
    setSaved(true);
  };

  const groups = CATEGORY_ORDER.map((cat) => ({ cat, items: draft.questions.filter((q) => q.category === cat) })).filter((g) => g.items.length);

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0 space-y-4">
        <Card>
          <SectionTitle aside={`Last saved ${formatDate(program.updatedAt)}`}>{draft.name} · {patient.name}</SectionTitle>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="tpl">Apply a template</label>
              <select id="tpl" className={inputClass} value={draft.templateId} onChange={(e) => applyTemplate(e.target.value)}>
                {PROGRAM_TEMPLATES.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
              <p className="mt-1 text-[10px] text-[#9AAAB0]">Applying a template resets which questions are on; custom questions are kept.</p>
            </div>
            <div>
              <span className={labelClass}>Check-in frequency</span>
              <Segmented ariaLabel="Frequency" value={draft.frequency} onChange={(f) => set({ frequency: f })} options={FREQS.map((f) => ({ value: f, label: FREQUENCY_LABEL[f] }))} />
            </div>
          </div>
          <div className="mt-4">
            <Toggle checked={draft.pulseKeyWeekly} onChange={(v) => set({ pulseKeyWeekly: v })} label="Weekly PulseKey reflection (voice + drawing)" description="Once a week the patient can add a short voice note and a drawing. Shown to you as counts only." />
          </div>
        </Card>

        <Card>
          <SectionTitle aside={<DraftWordingNote />}>Questions</SectionTitle>
          <div className="space-y-4">
            {groups.map(({ cat, items }) => (
              <div key={cat}>
                <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-[#5E767E]">{cat}</p>
                <ul className="space-y-2">
                  {items.map((q) => (
                    <li key={q.id} className={`flex items-start gap-3 rounded-xl border px-3 py-2 ${q.enabled ? "border-[#123F52]/10 bg-white" : "border-transparent bg-[#F5F8F6] opacity-70"}`}>
                      <input type="checkbox" checked={q.enabled} onChange={(e) => setQ(q.id, { enabled: e.target.checked })} aria-label={`Enable: ${q.text}`} className="mt-2.5 size-4 accent-[#17A7A3]" />
                      <div className="min-w-0 flex-1">
                        <input className={`${inputClass} !py-1.5`} value={q.text} onChange={(e) => setQ(q.id, { text: e.target.value })} aria-label="Question wording" />
                        <p className="mt-0.5 text-[10px] text-[#9AAAB0]">
                          {TYPE_LABEL[q.type]}{q.unit ? ` · ${q.unit}` : ""}
                          {q.measureId ? " · linked to a tracked measure: wording changes apply to every patient using it" : ""}
                        </p>
                      </div>
                      {q.custom && <button title="Remove question" onClick={() => set({ questions: draft.questions.filter((x) => x.id !== q.id) })} className="mt-1.5 rounded-lg p-1.5 text-[#A03E31] hover:bg-[#FBE9E6]"><Trash2 className="size-3.5" /></button>}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <CustomQuestionForm onAdd={(q) => set({ questions: [...draft.questions, q] })} />
          </div>
        </Card>

        <div className="sticky bottom-3 z-10 flex items-center justify-end gap-2 rounded-2xl border border-[#123F52]/10 bg-white/95 p-3 shadow-md backdrop-blur">
          <span className="mr-auto text-xs text-[#5E767E]">{dirty ? "Unsaved changes" : saved ? "Saved. The patient's next check-in uses this program." : "No changes"}</span>
          <Button variant="ghost" disabled={!dirty} onClick={() => { setDraft(initial); setSaved(false); }}><Undo2 className="size-4" /> Discard</Button>
          <Button disabled={!dirty} onClick={save}><Save className="size-4" /> Save program</Button>
        </div>
      </div>
      <div className="lg:sticky lg:top-20 lg:self-start">
        <PhonePreview questions={draft.questions} frequency={draft.frequency} pulseKeyWeekly={draft.pulseKeyWeekly} patientFirstName={patient.name.split(" ")[0]} />
      </div>
    </div>
  );
}

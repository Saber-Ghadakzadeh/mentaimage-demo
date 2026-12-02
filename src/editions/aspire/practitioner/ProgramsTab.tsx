// Programs tab: choose a patient (or browse the template library) and edit the monitoring program.
import { useState } from "react";
import { FREQUENCY_LABEL, PROGRAM_TEMPLATES, QUESTION_LIBRARY } from "../config";
import { measureQuestion, selectProgram, term, useAspire } from "../store";
import { Card, EmptyState } from "../ui";
import { PhonePreview } from "./PhonePreview";
import { ProgramEditor } from "./ProgramEditor";
import { DraftWordingNote, inputClass, labelClass, patientsFor } from "./shared";

const LIBRARY = "__library";

export function ProgramsTab({ nd, selectedId, onSelect }: { nd: string; selectedId: string | null; onSelect: (id: string) => void }) {
  const { state } = useAspire();
  const [libraryMode, setLibraryMode] = useState(false);
  const patients = patientsFor(state, nd);
  const target = libraryMode ? LIBRARY : selectedId ?? LIBRARY;
  const patient = state.patients.find((p) => p.id === target);
  const program = patient ? selectProgram(state, patient.id) : undefined;

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div className="w-full md:max-w-md">
            <label className={labelClass} htmlFor="prog-target">Edit the program for</label>
            <select id="prog-target" className={inputClass} value={target}
              onChange={(e) => { if (e.target.value === LIBRARY) setLibraryMode(true); else { setLibraryMode(false); onSelect(e.target.value); } }}>
              <option value={LIBRARY}>Template library (preconfigured monitoring templates)</option>
              {patients.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.presentingConcern}</option>)}
            </select>
          </div>
          <DraftWordingNote />
        </div>
      </Card>
      {patient && program
        ? <ProgramEditor key={patient.id} patient={patient} program={program} />
        : target === LIBRARY ? <TemplateLibrary /> : <EmptyState>No program found for this {term(state, "patient", "patient").toLowerCase()}.</EmptyState>}
    </div>
  );
}

function TemplateLibrary() {
  const { state } = useAspire();
  const [selected, setSelected] = useState(PROGRAM_TEMPLATES[0].id);
  const tpl = PROGRAM_TEMPLATES.find((t) => t.id === selected)!;
  const questions = QUESTION_LIBRARY.map((q) => ({ ...q, text: q.measureId ? measureQuestion(state, q.measureId) : q.text, enabled: tpl.questionIds.includes(q.id) }));
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-3">
        <p className="text-xs text-[#5E767E]">Preconfigured naturopathic monitoring templates. Choose a patient above to apply one and adjust it.</p>
        {PROGRAM_TEMPLATES.map((t) => (
          <button key={t.id} onClick={() => setSelected(t.id)}
            className={`w-full rounded-2xl border bg-white p-4 text-left transition ${t.id === selected ? "border-[#17A7A3] ring-4 ring-[#17A7A3]/10" : "border-[#123F52]/10 hover:border-[#17A7A3]/40"}`}>
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-display text-base font-semibold text-[#123F52]">{t.name}</p>
              <span className="text-[11px] font-semibold text-[#5E767E]">{FREQUENCY_LABEL[t.frequency]} · {t.questionIds.length} questions</span>
            </div>
            <p className="text-sm text-[#5E767E]">{t.description}</p>
          </button>
        ))}
      </div>
      <PhonePreview questions={questions} frequency={tpl.frequency} pulseKeyWeekly patientFirstName="there" />
    </div>
  );
}

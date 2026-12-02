// Add a custom program question (scale, yes/no, numeric, free text).
import { useState } from "react";
import { Plus } from "lucide-react";
import type { ProgramQuestion, QuestionType } from "../types";
import { Button } from "../ui";
import { inputClass, labelClass } from "./shared";

const TYPE_LABEL: Record<QuestionType, string> = { scale: "Scale (0-10)", yesno: "Yes / no", number: "Numeric", text: "Free text" };

export function CustomQuestionForm({ onAdd }: { onAdd: (q: ProgramQuestion) => void }) {
  const [text, setText] = useState("");
  const [type, setType] = useState<QuestionType>("scale");
  const [unit, setUnit] = useState("");
  const add = () => {
    if (!text.trim()) return;
    onAdd({
      id: `q-custom-${Date.now().toString(36)}`, text: text.trim(), type, category: "Custom", enabled: true, custom: true,
      ...(type === "scale" ? { min: 0, max: 10 } : type === "number" ? { min: 0, max: 100, unit: unit.trim() || undefined } : {}),
    });
    setText(""); setUnit("");
  };
  return (
    <div className="rounded-xl border border-dashed border-[#123F52]/20 p-3">
      <p className="mb-2 text-xs font-bold text-[#123F52]">Add a custom question</p>
      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_160px_100px_auto] sm:items-end">
        <div><label className={labelClass}>Question</label><input className={inputClass} value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Did you take it before bed?" /></div>
        <div>
          <label className={labelClass}>Type</label>
          <select className={inputClass} value={type} onChange={(e) => setType(e.target.value as QuestionType)}>
            {(Object.keys(TYPE_LABEL) as QuestionType[]).map((t) => <option key={t} value={t}>{TYPE_LABEL[t]}</option>)}
          </select>
        </div>
        <div><label className={labelClass}>Unit</label><input className={inputClass} disabled={type !== "number"} value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="cups" /></div>
        <Button variant="secondary" onClick={add} disabled={!text.trim()}><Plus className="size-4" /> Add</Button>
      </div>
      <p className="mt-1.5 text-[10px] text-[#9AAAB0]">Suggested for dosing and timing questions, e.g. "Did you take it before bed?" Custom answers appear in the data table, not in trend summaries.</p>
    </div>
  );
}

export { TYPE_LABEL };

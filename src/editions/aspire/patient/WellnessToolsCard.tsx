// Patient wellness exercises (from the PulseKey app). Only the ones the ND chose are shown, inside
// "Your tools" (see ../lifestyle/LibraryCard). Starting one is simulated here and logs a use.
import { Play, X } from "lucide-react";
import { createPortal } from "react-dom";
import { WELLNESS_CATEGORIES, WELLNESS_TOOLS } from "../config";
import { useAspire } from "../store";
import { Button, SimulatedTag } from "../ui";
import { NewBadge } from "../lifestyle/meta";

type WellnessTool = (typeof WELLNESS_TOOLS)[number];
const catLabel = (id: string) => WELLNESS_CATEGORIES.find((c) => c.id === id)?.label ?? "";

export function WellnessRow({ tool, uses, isNew, onOpen }: { tool: WellnessTool; uses?: number; isNew: boolean; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} data-wellness={tool.id}
      className="flex min-h-14 w-full items-center gap-3 rounded-xl border border-[#17A7A3]/30 bg-[#E7F7F1]/60 p-3 text-left transition hover:border-[#17A7A3]/50 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#17A7A3]/25">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-[#118985]"><Play className="size-4" /></span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 text-sm font-bold text-[#123F52]">{tool.title}{isNew && <NewBadge />}</span>
        <span className="block text-xs text-[#7C8E93]">{catLabel(tool.category)} · {tool.minutes} min{uses ? ` · used ${uses}x this week` : ""}</span>
      </span>
    </button>
  );
}

export function WellnessDialog({ tool, patientId, ndName, onClose }: { tool: WellnessTool; patientId: string; ndName: string; onClose: () => void }) {
  const { dispatch } = useAspire();
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-[#071F2B]/50 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="tool-title" onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <SimulatedTag>Runs in the PulseKey app</SimulatedTag>
            <h3 id="tool-title" className="font-display mt-2 text-xl font-semibold text-[#123F52]">{tool.title}</h3>
            <p className="text-xs text-[#7C8E93]">{catLabel(tool.category)} · about {tool.minutes} minutes · chosen by {ndName}</p>
          </div>
          <button onClick={onClose} aria-label="Close" className="grid size-9 shrink-0 place-items-center rounded-full bg-[#EEF2F1]"><X className="size-4" /></button>
        </div>
        <p className="mt-4 text-sm leading-relaxed text-[#5E767E]">In the real app this opens the guided exercise. Here you can mark it as done to see how use is logged for your practitioner.</p>
        <div className="mt-6 grid gap-2 sm:grid-cols-2">
          <Button onClick={() => { dispatch({ type: "logWellnessUse", patientId, toolId: tool.id, minutes: tool.minutes }); onClose(); }} className="min-h-12">Mark as done</Button>
          <Button variant="secondary" onClick={() => { dispatch({ type: "logWellnessUse", patientId, toolId: tool.id, minutes: Math.max(1, Math.round(tool.minutes / 2)), endedEarly: true }); onClose(); }} className="min-h-12">Stopped early</Button>
        </div>
      </div>
    </div>, document.body);
}

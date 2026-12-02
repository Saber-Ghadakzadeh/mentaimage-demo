// Patient wellness tools: every tool from the PulseKey app is available; the ND's recommendations
// are shown first. Starting a tool is simulated here and logs a use (as the real app does).
import { useState } from "react";
import { Play, Sparkles, X } from "lucide-react";
import { createPortal } from "react-dom";
import { WELLNESS_CATEGORIES, WELLNESS_TOOLS } from "../config";
import { useAspire } from "../store";
import { wellnessUsage } from "../summary";
import { Button, Card, Eyebrow, SimulatedTag } from "../ui";

export function WellnessToolsCard({ patientId, wide }: { patientId: string; wide: boolean }) {
  const { state, dispatch } = useAspire();
  const [open, setOpen] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const patient = state.patients.find((p) => p.id === patientId);
  const ndName = state.practitioners.find((p) => p.id === patient?.practitionerId)?.name.replace(/,.*$/, "") ?? "your ND";
  const recs = state.wellnessRecs[patientId] ?? [];
  const usage = wellnessUsage(state, patientId, 7);
  const recommended = WELLNESS_TOOLS.filter((t) => recs.includes(t.id));
  const others = WELLNESS_TOOLS.filter((t) => !recs.includes(t.id));
  const tool = WELLNESS_TOOLS.find((t) => t.id === open);
  const catLabel = (id: string) => WELLNESS_CATEGORIES.find((c) => c.id === id)?.label ?? "";

  const Row = ({ t, rec }: { t: (typeof WELLNESS_TOOLS)[number]; rec: boolean }) => (
    <button type="button" onClick={() => setOpen(t.id)}
      className={`flex min-h-14 w-full items-center gap-3 rounded-xl border p-3 text-left transition hover:border-[#17A7A3]/50 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#17A7A3]/25 ${rec ? "border-[#17A7A3]/30 bg-[#E7F7F1]/60" : "border-[#123F52]/10 bg-[#FAFCFB]"}`}>
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-[#118985]"><Play className="size-4" /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold text-[#123F52]">{t.title}</span>
        <span className="block text-xs text-[#7C8E93]">{catLabel(t.category)} · {t.minutes} min{usage.byTool.get(t.id) ? ` · used ${usage.byTool.get(t.id)!.uses}x this week` : ""}</span>
      </span>
    </button>
  );

  return (
    <Card>
      <Eyebrow>Wellness tools</Eyebrow>
      <h2 className="font-display mt-1 text-xl font-semibold text-[#123F52]">Short exercises, any time</h2>
      {recommended.length > 0 && (
        <>
          <p className="mt-3 flex items-center gap-1.5 text-xs font-bold text-[#118985]"><Sparkles className="size-3.5" /> Recommended by {ndName}</p>
          <div className={`mt-2 grid gap-2 ${wide ? "sm:grid-cols-2" : ""}`}>{recommended.map((t) => <Row key={t.id} t={t} rec />)}</div>
        </>
      )}
      <button type="button" onClick={() => setShowAll(!showAll)} className="mt-4 text-sm font-bold text-[#147D79]">
        {showAll ? "Hide other tools" : `${recommended.length ? "More tools" : "All tools"} (${others.length})`}
      </button>
      {showAll && <div className={`mt-2 grid gap-2 ${wide ? "sm:grid-cols-2" : ""}`}>{others.map((t) => <Row key={t.id} t={t} rec={false} />)}</div>}

      {tool && createPortal(
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-[#071F2B]/50 p-0 sm:items-center sm:p-4" onClick={() => setOpen(null)}>
          <div role="dialog" aria-modal="true" aria-labelledby="tool-title" onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <SimulatedTag>Runs in the PulseKey app</SimulatedTag>
                <h3 id="tool-title" className="font-display mt-2 text-xl font-semibold text-[#123F52]">{tool.title}</h3>
                <p className="text-xs text-[#7C8E93]">{catLabel(tool.category)} · about {tool.minutes} minutes{recs.includes(tool.id) ? ` · recommended by ${ndName}` : ""}</p>
              </div>
              <button onClick={() => setOpen(null)} aria-label="Close" className="grid size-9 shrink-0 place-items-center rounded-full bg-[#EEF2F1]"><X className="size-4" /></button>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-[#5E767E]">In the real app this opens the guided exercise. Here you can mark it as done to see how use is logged for your practitioner.</p>
            <div className="mt-6 grid gap-2 sm:grid-cols-2">
              <Button onClick={() => { dispatch({ type: "logWellnessUse", patientId, toolId: tool.id, minutes: tool.minutes }); setOpen(null); }} className="min-h-12">Mark as done</Button>
              <Button variant="secondary" onClick={() => { dispatch({ type: "logWellnessUse", patientId, toolId: tool.id, minutes: Math.max(1, Math.round(tool.minutes / 2)), endedEarly: true }); setOpen(null); }} className="min-h-12">Stopped early</Button>
            </div>
          </div>
        </div>, document.body)}
    </Card>
  );
}

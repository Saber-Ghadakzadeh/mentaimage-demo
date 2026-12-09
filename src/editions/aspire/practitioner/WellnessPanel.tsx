// ND chooses wellness tools from the PulseKey app (select all, by category, or one by one).
// Together with the lifestyle library tools, these are the only tools the patient sees. Every use is logged.
import { Check, Minus } from "lucide-react";
import { WELLNESS_CATEGORIES, WELLNESS_TOOLS } from "../config";
import { useAspire } from "../store";
import { wellnessUsage } from "../summary";
import type { Patient } from "../types";
import { Card, formatDate } from "../ui";
import { InfoButton } from "../../../app/components/InfoPopup";
import { ASPIRE_INFO } from "../info";
import { ToolSelectionSummary } from "./ToolSelectionSummary";

function Box({ state }: { state: "on" | "off" | "some" }) {
  return (
    <span className={`grid size-5 shrink-0 place-items-center rounded-md border ${state === "off" ? "border-[#123F52]/25 bg-white" : "border-[#17A7A3] bg-[#17A7A3] text-white"}`}>
      {state === "on" && <Check className="size-3.5" />}{state === "some" && <Minus className="size-3.5" />}
    </span>
  );
}

export function WellnessPanel({ patient }: { patient: Patient }) {
  const { state, dispatch } = useAspire();
  const recs = state.wellnessRecs[patient.id] ?? [];
  const set = (ids: string[]) => dispatch({ type: "setWellnessRecs", patientId: patient.id, toolIds: ids });
  const toggle = (id: string) => set(recs.includes(id) ? recs.filter((r) => r !== id) : [...recs, id]);
  const usage = wellnessUsage(state, patient.id, 30);
  const allIds = WELLNESS_TOOLS.map((t) => t.id);
  const allState = recs.length === 0 ? "off" : recs.length === allIds.length ? "on" : "some";
  const practitioner = state.practitioners.find((p) => p.id === patient.practitionerId);

  return (
    <>
    <ToolSelectionSummary patient={patient} />
    <Card>
      <h3 className="font-display flex items-center gap-2 text-lg font-semibold text-[#123F52]">Recommended wellness tools <InfoButton info={ASPIRE_INFO.wellness} /></h3>
      <p className="mt-1 text-xs leading-relaxed text-[#5E767E]">
        These exercises are already in the PulseKey app. Pick the ones to recommend. {patient.name.split(" ")[0]} sees only the tools chosen here and in the lifestyle library, under "Your tools from {practitioner?.name.replace(/,.*$/, "") ?? "your ND"}". Tools you add show as New. Every use is logged.
      </p>

      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-[#F5F8F6] p-2.5"><p className="font-display text-xl font-semibold text-[#123F52]">{usage.total}</p><p className="text-[10px] text-[#7C8E93]">uses, last 30 days</p></div>
        <div className="rounded-xl bg-[#E7F7F1] p-2.5"><p className="font-display text-xl font-semibold text-[#118985]">{usage.recommendedUses}</p><p className="text-[10px] text-[#5E767E]">of chosen tools</p></div>
        <div className="rounded-xl bg-[#F5F8F6] p-2.5"><p className="font-display text-xl font-semibold text-[#123F52]">{usage.otherUses}</p><p className="text-[10px] text-[#7C8E93]">of tools no longer chosen</p></div>
      </div>

      <button type="button" onClick={() => set(allState === "on" ? [] : allIds)}
        className="mt-4 flex w-full items-center gap-3 rounded-xl border border-[#123F52]/12 bg-white px-3 py-2.5 text-left text-sm font-bold text-[#123F52] hover:border-[#17A7A3]/50">
        <Box state={allState} /> Recommend all {allIds.length} tools <span className="ml-auto text-xs font-semibold text-[#7C8E93]">{recs.length} selected</span>
      </button>

      <div className="mt-3 space-y-3">
        {WELLNESS_CATEGORIES.map((cat) => {
          const tools = WELLNESS_TOOLS.filter((t) => t.category === cat.id);
          const on = tools.filter((t) => recs.includes(t.id)).length;
          const catState = on === 0 ? "off" : on === tools.length ? "on" : "some";
          return (
            <div key={cat.id} className="rounded-xl border border-[#123F52]/10">
              <button type="button" onClick={() => set(catState === "on" ? recs.filter((r) => !tools.some((t) => t.id === r)) : [...recs, ...tools.map((t) => t.id)])}
                className="flex w-full items-center gap-3 rounded-t-xl bg-[#F5F8F6] px-3 py-2 text-left">
                <Box state={catState} />
                <span className="min-w-0"><span className="block text-sm font-bold text-[#123F52]">{cat.label}</span><span className="block text-[11px] text-[#7C8E93]">{cat.short}</span></span>
              </button>
              <ul className="divide-y divide-[#123F52]/8">
                {tools.map((t) => {
                  const u = usage.byTool.get(t.id);
                  const checked = recs.includes(t.id);
                  return (
                    <li key={t.id}>
                      <button type="button" onClick={() => toggle(t.id)} aria-pressed={checked} className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-[#F5F8F6]">
                        <Box state={checked ? "on" : "off"} />
                        <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-[#123F52]">{t.title}</span><span className="block text-[11px] text-[#7C8E93]">{t.minutes} min</span></span>
                        <span className="shrink-0 text-right text-[11px] text-[#5E767E]">
                          {u ? <><span className="block font-bold text-[#123F52]">{u.uses}x</span>last {formatDate(u.lastUsed!)}</> : <span className="text-[#9AAAB0]">Not used</span>}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-[10px] leading-relaxed text-[#9AAAB0]">Usage counts come from the app's activity log (tool, date, minutes, ended early). Choosing a tool for one patient does not change the app for others.</p>
    </Card>
    </>
  );
}

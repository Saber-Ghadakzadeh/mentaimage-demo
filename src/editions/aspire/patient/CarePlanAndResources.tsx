// "My care plan" reminder (practitioner-set, read only) and illustrative self-care resources.
import { useState } from "react";
import { BookOpen, Clock, X } from "lucide-react";
import { CARE_PLAN_CATEGORY_LABEL, SELF_CARE_RESOURCES } from "../config";
import { useAspire } from "../store";
import type { CarePlanCategory } from "../types";
import { Button, Card, EmptyState, Eyebrow, SimulatedTag } from "../ui";

const ORDER: CarePlanCategory[] = ["lifestyle", "nutrition", "supplement", "modality"];

export function CarePlanCard({ patientId }: { patientId: string }) {
  const { state } = useAspire();
  const items = state.carePlans[patientId] ?? [];
  return (
    <Card>
      <Eyebrow>My care plan</Eyebrow>
      <h2 className="font-display mt-1 text-xl font-semibold text-[#123F52]">Your plan reminder</h2>
      <p className="mt-1 rounded-xl bg-[#FFF8E3] px-3 py-2 text-sm font-semibold text-[#7A5D0E]">
        Your care plan is set by your practitioner. Flag or contact the clinic if you need to make any adjustments or changes.
      </p>
      {items.length === 0 ? <div className="mt-4"><EmptyState>No plan items yet.</EmptyState></div> : (
        <div className="mt-4 space-y-4">
          {ORDER.map((cat) => {
            const group = items.filter((i) => i.category === cat);
            if (!group.length) return null;
            return (
              <div key={cat}>
                <p className="text-xs font-bold uppercase tracking-wider text-[#5E767E]">{CARE_PLAN_CATEGORY_LABEL[cat]}</p>
                <ul className="mt-2 space-y-2">
                  {group.map((i) => (
                    <li key={i.id} className="rounded-xl border border-[#123F52]/10 bg-[#FAFCFB] p-3">
                      <p className="text-base font-bold text-[#123F52]">{i.title}</p>
                      {i.schedule && <p className="mt-0.5 flex items-center gap-1.5 text-sm font-semibold text-[#118985]"><Clock className="size-3.5" /> {i.schedule}</p>}
                      <p className="mt-1 text-sm text-[#5E767E]">{i.detail}</p>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}

export function ResourcesCard({ wide }: { wide: boolean }) {
  const [open, setOpen] = useState<string | null>(null);
  const resource = SELF_CARE_RESOURCES.find((r) => r.id === open);
  return (
    <Card>
      <Eyebrow>Self-care resources</Eyebrow>
      <h2 className="font-display mt-1 text-xl font-semibold text-[#123F52]">Short reads from your clinic</h2>
      <div className={`mt-4 grid gap-2 ${wide ? "sm:grid-cols-2" : ""}`}>
        {SELF_CARE_RESOURCES.map((r) => (
          <button key={r.id} type="button" onClick={() => setOpen(r.id)}
            className="flex min-h-14 items-center gap-3 rounded-xl border border-[#123F52]/10 bg-[#FAFCFB] p-3 text-left transition hover:border-[#17A7A3]/50 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#17A7A3]/25">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#E7F7F1] text-[#118985]"><BookOpen className="size-5" /></span>
            <span className="min-w-0">
              <span className="block text-sm font-bold text-[#123F52]">{r.title}</span>
              <span className="block text-xs text-[#7C8E93]">{r.tag} · {r.minutes} min</span>
            </span>
          </button>
        ))}
      </div>
      {resource && (
        <div className="fixed inset-0 z-[90] flex items-end justify-center bg-[#071F2B]/50 p-0 sm:items-center sm:p-4" onClick={() => setOpen(null)}>
          <div role="dialog" aria-modal="true" aria-labelledby="resource-title" onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <SimulatedTag>Illustrative placeholder</SimulatedTag>
                <h3 id="resource-title" className="font-display mt-2 text-xl font-semibold text-[#123F52]">{resource.title}</h3>
                <p className="text-xs text-[#7C8E93]">{resource.tag} · {resource.minutes} min read</p>
              </div>
              <button onClick={() => setOpen(null)} aria-label="Close" className="grid size-9 shrink-0 place-items-center rounded-full bg-[#EEF2F1]"><X className="size-4" /></button>
            </div>
            <p className="mt-4 text-base leading-relaxed text-[#20343C]">
              This is placeholder content for the prototype. In a pilot, Aspire Health would supply and approve its own resources for this space.
            </p>
            <p className="mt-3 text-sm text-[#5E767E]">General information only. It is not medical advice and does not replace your practitioner's guidance.</p>
            <Button onClick={() => setOpen(null)} className="mt-6 w-full min-h-12">Close</Button>
          </div>
        </div>
      )}
    </Card>
  );
}

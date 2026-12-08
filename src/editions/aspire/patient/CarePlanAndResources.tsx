// "My care plan" reminder (practitioner-set, read only) (the lifestyle library lives in ../lifestyle).
import { Clock } from "lucide-react";
import { CARE_PLAN_CATEGORY_LABEL } from "../config";
import { useAspire } from "../store";
import type { CarePlanCategory } from "../types";
import { Card, EmptyState, Eyebrow } from "../ui";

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

// Quick supplement adherence ("Took it today?") and refill requests, per tracked care-plan supplement.
import { useState } from "react";
import { Check, Package, X } from "lucide-react";
import { DEMO_TODAY } from "../config";
import { selectProduct, useAspire } from "../store";
import type { RefillStatus } from "../types";
import { Button, Card, Eyebrow, Pill, formatDate } from "../ui";

const REFILL_LABEL: Record<RefillStatus, string> = { pending: "Refill requested", approved: "Refill approved", rejected: "Refill not approved", fulfilled: "Refill picked up" };
const REFILL_TONE = { pending: "neutral", approved: "good", rejected: "bad", fulfilled: "muted" } as const;

export function SupplementsCard({ patientId }: { patientId: string }) {
  const { state } = useAspire();
  const items = (state.carePlans[patientId] ?? []).filter((i) => i.category === "supplement");
  if (!items.length) return null;
  return (
    <Card>
      <Eyebrow>My supplements</Eyebrow>
      <h2 className="font-display mt-1 text-xl font-semibold text-[#123F52]">Took it today?</h2>
      <p className="mt-1 text-sm text-[#5E767E]">A quick tap helps your practitioner see how the plan is going.</p>
      <ul className="mt-4 space-y-4">
        {items.map((item) => <SupplementRow key={item.id} patientId={patientId} itemId={item.id} />)}
      </ul>
    </Card>
  );
}

function SupplementRow({ patientId, itemId }: { patientId: string; itemId: string }) {
  const { state, dispatch } = useAspire();
  const [requesting, setRequesting] = useState(false);
  const [note, setNote] = useState("");
  const item = (state.carePlans[patientId] ?? []).find((i) => i.id === itemId);
  if (!item) return null;
  const product = item.productId ? selectProduct(state, item.productId) : undefined;
  const today = state.checkIns.find((c) => c.patientId === patientId && c.date === DEMO_TODAY);
  const taken = today?.adherence[item.id];
  const refills = state.refills
    .filter((r) => r.patientId === patientId && r.carePlanItemId === item.id)
    .sort((a, b) => b.requestedOn.localeCompare(a.requestedOn));
  const latest = refills[0];
  const pending = refills.some((r) => r.status === "pending");

  const log = (value: boolean) => dispatch({ type: "logAdherence", patientId, carePlanItemId: item.id, taken: value });
  const submit = () => {
    dispatch({ type: "requestRefill", patientId, carePlanItemId: item.id, note });
    setRequesting(false); setNote("");
  };

  return (
    <li className="rounded-2xl border border-[#123F52]/10 bg-[#FAFCFB] p-4">
      <p className="text-base font-bold text-[#123F52]">{item.title}</p>
      {item.schedule && <p className="mt-0.5 text-sm text-[#5E767E]">{item.schedule}</p>}
      {item.trackAdherence && (
        <div className="mt-3 grid grid-cols-2 gap-2" role="group" aria-label={`Did you take ${item.title} today?`}>
          {([[true, "Yes, taken", Check], [false, "Not today", X]] as const).map(([value, label, Icon]) => (
            <button key={label} type="button" onClick={() => log(value)} aria-pressed={taken === value}
              className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border text-sm font-bold transition ${taken === value
                ? value ? "border-[#17A7A3] bg-[#17A7A3] text-white" : "border-[#123F52] bg-[#123F52] text-white"
                : "border-[#123F52]/15 bg-white text-[#123F52] hover:border-[#17A7A3]/50"}`}>
              <Icon className="size-4" /> {label}
            </button>
          ))}
        </div>
      )}
      {product && (
        <div className="mt-3 border-t border-[#123F52]/10 pt-3">
          {latest && (
            <div className="mb-2">
              <Pill tone={REFILL_TONE[latest.status]}>{REFILL_LABEL[latest.status]} · {formatDate(latest.requestedOn)}</Pill>
              {latest.clinicNote && <p className="mt-1.5 text-sm text-[#5E767E]">Clinic note: {latest.clinicNote}</p>}
            </div>
          )}
          {requesting ? (
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-[#123F52]" htmlFor={`note-${item.id}`}>Note for the clinic (optional)</label>
              <textarea id={`note-${item.id}`} value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="For example, when you would like to pick it up"
                className="w-full rounded-xl border border-[#123F52]/15 bg-white p-3 text-base focus:outline-none focus-visible:ring-4 focus-visible:ring-[#17A7A3]/25" />
              <div className="flex gap-2">
                <Button onClick={submit} className="flex-1 min-h-11">Send request</Button>
                <Button variant="ghost" onClick={() => setRequesting(false)}>Cancel</Button>
              </div>
            </div>
          ) : (
            <Button variant="secondary" disabled={pending} onClick={() => setRequesting(true)} className="w-full min-h-11"
              title={pending ? "A refill request is already waiting for the clinic" : undefined}>
              <Package className="size-4" /> {pending ? "Refill request pending" : "Request refill"}
            </Button>
          )}
        </div>
      )}
    </li>
  );
}

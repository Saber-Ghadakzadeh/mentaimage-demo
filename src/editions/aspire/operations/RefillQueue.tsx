// Refill request queue: approve / reject pending requests, mark in-clinic approvals picked up.
import { useState } from "react";
import { Check, PackageCheck, X } from "lucide-react";
import { selectPatient, selectProduct, selectStock, useAspire } from "../store";
import type { RefillRequest, RefillStatus } from "../types";
import { Button, Card, EmptyState, Eyebrow, Pill, SimulatedTag, formatDate } from "../ui";
import { CHANNEL_LABEL, inputCls } from "./opsShared";

const STATUS: Record<RefillStatus, { label: string; tone: "good" | "neutral" | "bad" | "muted" }> = {
  pending: { label: "Pending", tone: "neutral" },
  approved: { label: "Approved", tone: "good" },
  rejected: { label: "Not approved", tone: "bad" },
  fulfilled: { label: "Picked up", tone: "muted" },
};

function PendingRow({ r }: { r: RefillRequest }) {
  const { state, dispatch } = useAspire();
  const [note, setNote] = useState("");
  const patient = selectPatient(state, r.patientId);
  const product = selectProduct(state, r.productId);
  const stock = selectStock(state, r.productId);
  const blocked = r.channel === "in_clinic" && stock < 1;
  return (
    <li className="rounded-xl border border-[#123F52]/10 p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-sm font-bold text-[#123F52]">{patient?.name ?? r.patientId} · {product?.name ?? r.productId}</p>
          <p className="mt-0.5 text-xs text-[#5E767E]">
            Requested {formatDate(r.requestedOn)} · {CHANNEL_LABEL[r.channel]}
            {r.channel === "in_clinic" ? ` · ${stock} on hand` : ""}
          </p>
          {r.patientNote && <p className="mt-1 text-xs italic text-[#3D5961]">Patient note: "{r.patientNote}"</p>}
        </div>
        <Pill tone="neutral">Pending</Pill>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <input className={`${inputCls} min-w-0 flex-1`} placeholder="Optional note to patient" value={note} onChange={(e) => setNote(e.target.value)} />
        <Button disabled={blocked} title={blocked ? "Out of stock. Order replenishment" : undefined}
          onClick={() => dispatch({ type: "decideRefill", requestId: r.id, decision: "approved", note: note.trim() || undefined })}>
          <Check className="size-4" /> Approve
        </Button>
        <Button variant="danger" onClick={() => dispatch({ type: "decideRefill", requestId: r.id, decision: "rejected", note: note.trim() || undefined })}>
          <X className="size-4" /> Reject
        </Button>
      </div>
      {blocked && <p className="mt-1.5 text-xs font-semibold text-[#A03E31]">Out of stock. Order replenishment below, then mark it received.</p>}
      {r.channel === "external" && <p className="mt-1.5 text-[11px] text-[#7C8E93]">Approving sends a simulated recommendation; clinic stock does not change.</p>}
    </li>
  );
}

export function RefillQueue({ scope }: { scope: Set<string> }) {
  const { state, dispatch } = useAspire();
  const inScope = state.refills.filter((r) => scope.has(r.patientId));
  const pending = inScope.filter((r) => r.status === "pending");
  const history = inScope.filter((r) => r.status !== "pending").sort((a, b) => (b.decidedOn ?? b.requestedOn).localeCompare(a.decidedOn ?? a.requestedOn));
  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Eyebrow>Step 3</Eyebrow>
          <h3 className="font-display text-lg font-semibold text-[#123F52]">Refill requests</h3>
        </div>
        <SimulatedTag>No real fulfilment</SimulatedTag>
      </div>
      <div className="mt-3">
        {pending.length ? (
          <ul className="space-y-2">{pending.map((r) => <PendingRow key={r.id} r={r} />)}</ul>
        ) : (
          <EmptyState>No pending refill requests. Patients can request a refill from their care plan.</EmptyState>
        )}
      </div>
      <h4 className="mt-5 text-xs font-bold uppercase tracking-wider text-[#5E767E]">History</h4>
      {history.length ? (
        <ul className="mt-2 divide-y divide-[#123F52]/8">
          {history.map((r) => {
            const s = STATUS[r.status];
            return (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#123F52]">{selectPatient(state, r.patientId)?.name} · {selectProduct(state, r.productId)?.name}</p>
                  <p className="text-xs text-[#7C8E93]">{CHANNEL_LABEL[r.channel]}{r.decidedOn ? ` · decided ${formatDate(r.decidedOn)}` : ""}{r.clinicNote ? ` · ${r.clinicNote}` : ""}</p>
                </div>
                <div className="flex items-center gap-2">
                  {r.status === "approved" && r.channel === "in_clinic" && (
                    <Button variant="secondary" className="min-h-8 px-3 text-xs" onClick={() => dispatch({ type: "fulfilRefill", requestId: r.id })}>
                      <PackageCheck className="size-3.5" /> Mark picked up
                    </Button>
                  )}
                  <Pill tone={s.tone}>{r.status === "approved" && r.channel === "external" ? "Recommended (simulated)" : r.status === "approved" ? "Ready for pickup" : s.label}</Pill>
                </div>
              </li>
            );
          })}
        </ul>
      ) : <p className="mt-2 text-xs text-[#7C8E93]">No decisions yet.</p>}
    </Card>
  );
}

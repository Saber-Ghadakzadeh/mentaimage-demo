// "Inventory & orders" tab: end-to-end refill, inventory and replenishment workflow (simulated).
import { Info, Store, Truck } from "lucide-react";
import { selectProduct, selectStock, useAspire } from "../store";
import { Card, EmptyState, Eyebrow, Pill, Stat } from "../ui";
import { ActivityCharts } from "./ActivityCharts";
import { InventoryTable } from "./InventoryTable";
import { CHANNEL_LABEL, itemChannel, patientIdsInScope, stockStatus, unitsDispensedLast30 } from "./opsShared";
import { RefillQueue } from "./RefillQueue";
import { Replenishment } from "./Replenishment";

const MODE_LABEL = { in_clinic: "Physical inventory", external: "External dispensary only", both: "Inventory + external dispensary" } as const;

function Recommendations({ scope }: { scope: Set<string> }) {
  const { state } = useAspire();
  const rows = state.patients.filter((p) => scope.has(p.id)).flatMap((p) =>
    (state.carePlans[p.id] ?? []).filter((i) => i.category === "supplement" && i.productId).map((i) => ({ patient: p, item: i })));
  return (
    <Card>
      <Eyebrow>Step 1 · from care plans</Eyebrow>
      <h3 className="font-display text-lg font-semibold text-[#123F52]">Active product recommendations</h3>
      <p className="mt-1 text-xs text-[#5E767E]">Read-only. Recorded by the practitioner in each care plan; patients log adherence and request refills from their app (step 2).</p>
      {rows.length ? (
        <ul className="mt-3 max-h-80 divide-y divide-[#123F52]/8 overflow-y-auto pr-1">
          {rows.map(({ patient, item }) => {
            const channel = itemChannel(state, patient.id, item.detail);
            const product = selectProduct(state, item.productId!);
            return (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#123F52]">{product?.name ?? item.title} <span className="font-normal text-[#5E767E]">· {patient.name}</span></p>
                  <p className="text-xs text-[#7C8E93]">{item.schedule ?? "As documented"}</p>
                </div>
                <span className="flex items-center gap-1.5">
                  <Pill tone="muted">{channel === "in_clinic" ? `In clinic · ${selectStock(state, item.productId!)} on hand` : "External (simulated)"}</Pill>
                </span>
              </li>
            );
          })}
        </ul>
      ) : <div className="mt-3"><EmptyState>No supplement recommendations in care plans for this view.</EmptyState></div>}
    </Card>
  );
}

export function ClinicOperations({ practitionerId }: { practitionerId: string }) {
  const { state } = useAspire();
  const scope = patientIdsInScope(state, practitionerId);
  const practitioner = state.practitioners.find((p) => p.id === practitionerId);
  const pending = state.refills.filter((r) => r.status === "pending" && scope.has(r.patientId)).length;
  const low = state.products.filter((p) => stockStatus(state, p.id) !== "ok").length;
  const out = state.products.filter((p) => stockStatus(state, p.id) === "out").length;
  const openOrders = state.replenishments.filter((o) => o.status === "ordered").length;
  const dispensed = unitsDispensedLast30(state);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#123F52]">Inventory & orders</h2>
          <p className="mt-1 text-sm text-[#5E767E]">
            {practitioner ? `Refill requests for ${practitioner.name}'s patients.` : "Clinic view: refill requests for all practitioners."} Inventory is shared clinic-wide.
          </p>
        </div>
        <p className="inline-flex items-center gap-1.5 rounded-xl border border-[#E0A100]/30 bg-[#FFF8E3] px-3 py-2 text-xs font-semibold text-[#7A5D0E]">
          <Info className="size-3.5" /> No real suppliers, payments or fulfilment are connected.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Orders pending" value={pending} sub="Refill requests awaiting a decision" tone={pending ? "bad" : undefined} />
        <Stat label="Low-stock products" value={low} sub={out ? `${out} out of stock` : "At or below reorder point"} tone={low ? "bad" : "good"} />
        <Stat label="Replenishment orders open" value={openOrders} sub="Simulated supplier orders" />
        <Stat label="Units dispensed (30 days)" value={dispensed} sub="In-clinic stock, clinic-wide" />
      </div>

      <Card className="!p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-[#123F52]">Dispensing mode by practitioner:</span>
          {state.practitioners.map((p) => (
            <Pill key={p.id} tone={p.id === practitionerId ? "good" : "muted"}>
              {p.preferences.dispensary === "external" ? <Truck className="size-3" /> : <Store className="size-3" />}
              {p.name.replace(", ND", "")}: {MODE_LABEL[p.preferences.dispensary]}
            </Pill>
          ))}
        </div>
        {practitioner?.preferences.dispensary === "external" && (
          <p className="mt-2 text-xs text-[#5E767E]">
            {practitioner.name} recommends products through an external dispensary ({CHANNEL_LABEL.external.toLowerCase()}). In-clinic inventory is optional for this practitioner; it is shown below for the clinic as a whole.
          </p>
        )}
      </Card>

      <div className="grid gap-4 xl:grid-cols-2">
        <Recommendations scope={scope} />
        <RefillQueue scope={scope} />
      </div>
      <InventoryTable />
      <Replenishment />
      <ActivityCharts />
    </div>
  );
}

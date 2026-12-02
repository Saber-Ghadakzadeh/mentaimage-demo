// Clinic inventory table with inline stock count adjustment.
import { useState } from "react";
import { Pencil } from "lucide-react";
import { pendingReplenishmentQty, selectStock, useAspire } from "../store";
import type { Product } from "../types";
import { Button, Card, Eyebrow, Pill } from "../ui";
import { STATUS_LABEL, STATUS_TONE, inputCls, stockStatus } from "./opsShared";

function CountCell({ product }: { product: Product }) {
  const { state, dispatch } = useAspire();
  const onHand = selectStock(state, product.id);
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(String(onHand));
  if (!editing) {
    return (
      <button className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 font-display text-base font-semibold text-[#123F52] hover:bg-[#123F52]/5"
        title="Adjust count" onClick={() => { setValue(String(onHand)); setEditing(true); }}>
        {onHand} <Pencil className="size-3 text-[#7C8E93]" />
      </button>
    );
  }
  const save = () => {
    const n = Number(value);
    if (Number.isFinite(n) && n >= 0) dispatch({ type: "adjustStock", productId: product.id, onHand: n });
    setEditing(false);
  };
  return (
    <span className="inline-flex items-center gap-1">
      <input type="number" min={0} className={`${inputCls} w-16`} value={value} autoFocus
        onChange={(e) => setValue(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") save(); if (e.key === "Escape") setEditing(false); }} />
      <Button className="min-h-8 px-2.5 text-xs" onClick={save}>Save</Button>
    </span>
  );
}

export function InventoryTable() {
  const { state } = useAspire();
  return (
    <Card>
      <Eyebrow>Step 4</Eyebrow>
      <h3 className="font-display text-lg font-semibold text-[#123F52]">Clinic inventory</h3>
      <p className="mt-1 text-xs text-[#5E767E]">Shared physical stock for the clinic. Click a count to adjust it after a manual stock check. Brands are fictional.</p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b border-[#123F52]/10 text-[11px] uppercase tracking-wider text-[#5E767E]">
              <th className="py-2 pr-3 font-bold">Product</th>
              <th className="py-2 pr-3 font-bold">Category</th>
              <th className="py-2 pr-3 text-right font-bold">On hand</th>
              <th className="py-2 pr-3 text-right font-bold">Reorder pt</th>
              <th className="py-2 pr-3 text-right font-bold">Par</th>
              <th className="py-2 pr-3 text-right font-bold">On order</th>
              <th className="py-2 font-bold">Status</th>
            </tr>
          </thead>
          <tbody>
            {state.products.map((p) => {
              const status = stockStatus(state, p.id);
              const onOrder = pendingReplenishmentQty(state, p.id);
              return (
                <tr key={p.id} className="border-b border-[#123F52]/6 last:border-0">
                  <td className="py-2 pr-3">
                    <p className="font-semibold text-[#123F52]">{p.name}</p>
                    <p className="text-[11px] text-[#7C8E93]">{p.brand} · {p.form}</p>
                  </td>
                  <td className="py-2 pr-3 text-[#3D5961]">{p.category}</td>
                  <td className="py-2 pr-3 text-right"><CountCell key={selectStock(state, p.id)} product={p} /></td>
                  <td className="py-2 pr-3 text-right text-[#3D5961]">{p.reorderPoint}</td>
                  <td className="py-2 pr-3 text-right text-[#3D5961]">{p.parLevel}</td>
                  <td className="py-2 pr-3 text-right text-[#3D5961]">{onOrder || "-"}</td>
                  <td className="py-2"><Pill tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Pill></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

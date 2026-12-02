// Replenishment suggestions for low-stock products, plus open (simulated) orders.
import { useState } from "react";
import { PackagePlus, Truck } from "lucide-react";
import { isLowStock, pendingReplenishmentQty, selectProduct, selectStock, useAspire } from "../store";
import type { Product } from "../types";
import { Button, Card, EmptyState, Eyebrow, SimulatedTag, cad, formatDate } from "../ui";
import { inputCls, suggestedQty } from "./opsShared";

function SuggestionRow({ product }: { product: Product }) {
  const { state, dispatch } = useAspire();
  const suggested = suggestedQty(state, product);
  const [qty, setQty] = useState(String(suggested));
  const n = Math.round(Number(qty));
  const onOrder = pendingReplenishmentQty(state, product.id);
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#123F52]/10 p-3">
      <div className="min-w-0">
        <p className="text-sm font-bold text-[#123F52]">{product.name}</p>
        <p className="text-xs text-[#5E767E]">
          {selectStock(state, product.id)} on hand · {onOrder} on order · par {product.parLevel}
          {suggested > 0 ? ` · suggested ${suggested} (par - on hand - on order)` : " · covered by open orders"}
        </p>
      </div>
      {suggested > 0 && (
        <div className="flex items-center gap-2">
          <input type="number" min={1} className={`${inputCls} w-16`} value={qty} onChange={(e) => setQty(e.target.value)} aria-label={`Quantity for ${product.name}`} />
          <span className="hidden text-[11px] text-[#7C8E93] sm:inline">~{cad((n > 0 ? n : 0) * product.wholesaleCAD)}</span>
          <Button disabled={!(n >= 1)} onClick={() => dispatch({ type: "orderReplenishment", productId: product.id, qty: n })}>
            <PackagePlus className="size-4" /> Create order (simulated)
          </Button>
        </div>
      )}
    </li>
  );
}

export function Replenishment() {
  const { state, dispatch } = useAspire();
  const low = state.products.filter((p) => isLowStock(state, p.id));
  const open = state.replenishments.filter((o) => o.status === "ordered");
  const received = state.replenishments.filter((o) => o.status === "received").slice(0, 4);
  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Eyebrow>Step 5</Eyebrow>
          <h3 className="font-display text-lg font-semibold text-[#123F52]">Replenishment</h3>
        </div>
        <SimulatedTag>No real supplier connected</SimulatedTag>
      </div>
      <h4 className="mt-3 text-xs font-bold uppercase tracking-wider text-[#5E767E]">Suggestions (at or below reorder point)</h4>
      <div className="mt-2">
        {low.length ? (
          // key includes suggested qty so the input resets after an order is placed or stock changes
          <ul className="space-y-2">{low.map((p) => <SuggestionRow key={`${p.id}-${suggestedQty(state, p)}`} product={p} />)}</ul>
        ) : <EmptyState>All products are above their reorder point.</EmptyState>}
      </div>
      <h4 className="mt-5 text-xs font-bold uppercase tracking-wider text-[#5E767E]">Open orders</h4>
      {open.length ? (
        <ul className="mt-2 divide-y divide-[#123F52]/8">
          {open.map((o) => (
            <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <p className="text-sm text-[#123F52]"><span className="font-semibold">{selectProduct(state, o.productId)?.name}</span> · {o.qty} units · ordered {formatDate(o.createdOn)}</p>
              <Button variant="secondary" className="min-h-8 px-3 text-xs" onClick={() => dispatch({ type: "receiveReplenishment", orderId: o.id })}>
                <Truck className="size-3.5" /> Mark received
              </Button>
            </li>
          ))}
        </ul>
      ) : <p className="mt-2 text-xs text-[#7C8E93]">No open orders.</p>}
      {received.length > 0 && (
        <p className="mt-3 text-[11px] text-[#7C8E93]">
          Recently received: {received.map((o) => `${selectProduct(state, o.productId)?.name} x${o.qty} (${formatDate(o.receivedOn ?? o.createdOn)})`).join(" · ")}
        </p>
      )}
    </Card>
  );
}

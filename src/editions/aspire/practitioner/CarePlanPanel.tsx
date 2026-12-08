// Practitioner-documented care plan: list by category, add/edit/remove. Never generated.
import { useState } from "react";
import { Leaf, Pencil, Plus, Trash2 } from "lucide-react";
import { CARE_PLAN_CATEGORY_LABEL, CARE_PLAN_SUGGESTIONS } from "../config";
import { selectProduct, term, useAspire } from "../store";
import type { CarePlanCategory, CarePlanItem } from "../types";
import { Button, Card, EmptyState, formatDate, SimulatedTag } from "../ui";
import { inputClass, labelClass, SectionTitle, Toggle } from "./shared";

const CATEGORIES = Object.keys(CARE_PLAN_CATEGORY_LABEL) as CarePlanCategory[];
type Draft = Omit<CarePlanItem, "id" | "startDate">;
const empty = (category: CarePlanCategory = "supplement"): Draft => ({ category, title: "", detail: "", schedule: "", productId: undefined, trackAdherence: category === "supplement" });

export function CarePlanPanel({ patientId, onOpenWellness, onOpenLifestyle }: { patientId: string; onOpenWellness?: () => void; onOpenLifestyle?: () => void }) {
  const { state, dispatch } = useAspire();
  const items = state.carePlans[patientId] ?? [];
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const title = term(state, "carePlan", "Care plan");

  return (
    <Card>
      <SectionTitle aside={!adding && <span className="flex gap-2">{onOpenLifestyle && <Button variant="secondary" className="!min-h-8 !px-3 !text-xs" onClick={onOpenLifestyle}><Leaf className="size-3.5" /> Add from lifestyle library</Button>}<Button variant="secondary" className="!min-h-8 !px-3 !text-xs" onClick={() => { setAdding(true); setEditingId(null); }}><Plus className="size-3.5" /> Add item</Button></span>}>{title}</SectionTitle>
      <p className="-mt-2 mb-3 text-[11px] text-[#7C8E93]">Documented by the practitioner. PulseKey does not recommend treatments.</p>
      <div className="mb-3 flex flex-col gap-2 rounded-xl bg-[#F5F8F6] px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-[#5E767E]">Items you enter here drive the patient's adherence questions in check-ins and the refill timing. Copying from Jane or Fullscript is fine.</p>
        <button type="button" disabled aria-disabled="true" title="Not available in this demo"
          className="shrink-0 cursor-not-allowed rounded-lg border border-dashed border-[#123F52]/25 px-3 py-1.5 text-[11px] font-bold text-[#7C8E93]">
          Import from Fullscript (coming soon)
        </button>
      </div>
      {adding && (
        <ItemForm onOpenWellness={onOpenWellness} initial={empty()} submitLabel="Add to plan" onCancel={() => setAdding(false)}
          onSubmit={(item) => { dispatch({ type: "addCarePlanItem", patientId, item }); setAdding(false); }} />
      )}
      {items.length === 0 && !adding && <EmptyState>Nothing documented yet.</EmptyState>}
      <div className="space-y-4">
        {CATEGORIES.filter((cat) => items.some((i) => i.category === cat)).map((cat) => (
          <div key={cat}>
            <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-[#5E767E]">{CARE_PLAN_CATEGORY_LABEL[cat]}</p>
            <ul className="space-y-2">
              {items.filter((i) => i.category === cat).map((item) => editingId === item.id ? (
                <li key={item.id}>
                  <ItemForm onOpenWellness={onOpenWellness} initial={item} submitLabel="Save changes" onCancel={() => setEditingId(null)}
                    onSubmit={(d) => { dispatch({ type: "updateCarePlanItem", patientId, item: { ...item, ...d } }); setEditingId(null); }} />
                </li>
              ) : (
                <li key={item.id} className="flex items-start justify-between gap-3 rounded-xl border border-[#123F52]/10 px-3 py-2.5">
                  <div className="min-w-0 text-sm">
                    <p className="font-semibold text-[#123F52]">{item.title}{item.lifestyleToolId && <span className="ml-1.5 rounded-full bg-[#E7F7F1] px-1.5 py-0.5 text-[10px] font-bold text-[#118985]">Library</span>}</p>
                    {item.productId && <p className="text-[11px] text-[#7C8E93]">{selectProduct(state, item.productId)?.brand} · {selectProduct(state, item.productId)?.form}</p>}
                    {item.schedule && <p className="text-xs text-[#2F4F58]">{item.schedule}</p>}
                    {item.detail && <p className="text-xs text-[#5E767E]">{item.detail}</p>}
                    <p className="mt-0.5 text-[10px] text-[#9AAAB0]">Since {formatDate(item.startDate)}{item.trackAdherence ? " · adherence tracked in check-ins" : ""}</p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button title="Edit" onClick={() => { setEditingId(item.id); setAdding(false); }} className="rounded-lg p-1.5 text-[#5E767E] hover:bg-[#123F52]/5"><Pencil className="size-3.5" /></button>
                    <button title="Remove" onClick={() => { if (window.confirm(`Remove "${item.title}" from the plan?`)) dispatch({ type: "removeCarePlanItem", patientId, itemId: item.id }); }} className="rounded-lg p-1.5 text-[#A03E31] hover:bg-[#FBE9E6]"><Trash2 className="size-3.5" /></button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Card>
  );
}

function ItemForm({ initial, submitLabel, onSubmit, onCancel, onOpenWellness }: { initial: Draft; submitLabel: string; onSubmit: (d: Draft) => void; onCancel: () => void; onOpenWellness?: () => void }) {
  const { state } = useAspire();
  const [d, setD] = useState<Draft>({ category: initial.category, title: initial.title, detail: initial.detail, schedule: initial.schedule ?? "", productId: initial.productId, trackAdherence: initial.trackAdherence });
  const set = (patch: Partial<Draft>) => setD((prev) => ({ ...prev, ...patch }));
  const isSupplement = d.category === "supplement";
  const valid = d.title.trim() && (!isSupplement || d.productId);

  return (
    <form className="mb-3 space-y-3 rounded-xl border border-[#17A7A3]/30 bg-[#F5F8F6] p-3"
      onSubmit={(e) => { e.preventDefault(); if (valid) onSubmit({ ...d, title: d.title.trim(), detail: d.detail.trim(), schedule: d.schedule?.trim() || undefined, productId: isSupplement ? d.productId : undefined }); }}>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className={labelClass}>Category</label>
          <select className={inputClass} value={d.category} onChange={(e) => { const c = e.target.value as CarePlanCategory; set({ category: c, trackAdherence: c === "supplement" ? true : d.trackAdherence }); }}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{CARE_PLAN_CATEGORY_LABEL[c]}</option>)}
          </select>
        </div>
        {isSupplement && (
          <div>
            <label className={labelClass}>Product <SimulatedTag>Illustrative catalog</SimulatedTag></label>
            <select className={inputClass} value={d.productId ?? ""} onChange={(e) => { const p = selectProduct(state, e.target.value); set({ productId: e.target.value || undefined, title: p ? p.name : d.title }); }}>
              <option value="">Choose a product…</option>
              {state.products.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.brand} · {p.form}</option>)}
            </select>
          </div>
        )}
      </div>
      {d.category !== "supplement" && (
        <div>
          <label className={labelClass}>Suggestions</label>
          <select className={inputClass} value="" onChange={(e) => { const sug = CARE_PLAN_SUGGESTIONS[d.category as "lifestyle" | "nutrition" | "modality"][Number(e.target.value)]; if (sug) set({ title: sug.title, detail: sug.detail, schedule: sug.schedule ?? d.schedule }); }}>
            <option value="">Choose a suggestion, or write your own below…</option>
            {CARE_PLAN_SUGGESTIONS[d.category as "lifestyle" | "nutrition" | "modality"].map((sug, i) => <option key={sug.title} value={i}>{sug.title}</option>)}
          </select>
          {d.category === "lifestyle" && onOpenWellness && (
            <p className="mt-1.5 text-[11px] text-[#5E767E]">Breathing, grounding and relaxation exercises are in the PulseKey app. <button type="button" onClick={onOpenWellness} className="font-bold text-[#147D79] underline-offset-2 hover:underline">Recommend wellness tools</button></p>
          )}
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className={labelClass}>Title</label><input className={inputClass} value={d.title} onChange={(e) => set({ title: e.target.value })} placeholder="e.g. Evening wind-down routine" /></div>
        <div><label className={labelClass}>Schedule (as documented)</label><input className={inputClass} value={d.schedule ?? ""} onChange={(e) => set({ schedule: e.target.value })} placeholder="e.g. 1 capsule with dinner" /></div>
      </div>
      <div><label className={labelClass}>Practitioner notes / instructions</label><textarea rows={2} className={inputClass} value={d.detail} onChange={(e) => set({ detail: e.target.value })} /></div>
      <Toggle checked={d.trackAdherence} onChange={(v) => set({ trackAdherence: v })} label="Track adherence in check-ins" description="Patient is asked whether this was taken or done as agreed." />
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={!valid}>{submitLabel}</Button>
      </div>
    </form>
  );
}

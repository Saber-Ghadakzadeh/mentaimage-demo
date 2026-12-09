// ND view of the lifestyle library: chosen tools (the patient sees only these), what's helping (observations),
// suggestions to consider (ND only), add from the library.
import { useState } from "react";
import { Check, Flame, Plus, Trash2, Wand2 } from "lucide-react";
import { useAspire } from "../store";
import type { Patient } from "../types";
import { Button, Card, EmptyState, formatDate } from "../ui";
import { LIFESTYLE_CATEGORIES, LIFESTYLE_TOOLS } from "../lifestyle/data";
import type { LifestyleTool } from "../lifestyle/bankTypes";
import { catColor, EVIDENCE_LABEL, isLimitTool, subLabel, tint, ToolIcon, TEMPLATE_META, category } from "../lifestyle/meta";
import { suggestTools } from "../lifestyle/personalise";
import { chosenTools } from "../lifestyle/selection";
import { ToolSelectionSummary } from "./ToolSelectionSummary";
import { formatChange, logFor, toolById, whatsHelping } from "../lifestyle/stats";
import { inputClass, labelClass } from "./shared";

export function LifestylePanel({ patient }: { patient: Patient }) {
  const { state, dispatch } = useAspire();
  const first = patient.name.split(" ")[0];
  const planIds = (state.carePlans[patient.id] ?? []).map((i) => i.lifestyleToolId).filter((x): x is string => !!x);
  const add = (t: LifestyleTool) => {
    if (planIds.includes(t.id)) return;
    dispatch({ type: "addCarePlanItem", patientId: patient.id, item: { category: t.category === "nutrition" ? "nutrition" : "lifestyle", title: t.title, detail: t.hook, schedule: t.suggestedSchedule, trackAdherence: false, lifestyleToolId: t.id } });
  };
  const rows = whatsHelping(state, patient.id, 14);
  const suggestions = suggestTools(state, patient.id, 3);
  const chosen = chosenTools(state, patient.id).lifestyle;

  return (
    <>
      <ToolSelectionSummary patient={patient} />

      <Card>
        <h3 className="font-display text-lg font-semibold text-[#123F52]">Chosen lifestyle tools</h3>
        <p className="mt-0.5 text-xs text-[#5E767E]">{first} sees these in the app. Change them at any visit or from here.</p>
        {chosen.length === 0 ? <div className="mt-3"><EmptyState>No lifestyle tools chosen yet.</EmptyState></div> : (
          <ul className="mt-3 space-y-2" data-testid="chosen-lifestyle">
            {chosen.map((x) => (
              <li key={x.itemId} data-tool={x.tool.id} className="flex items-center gap-3 rounded-xl border border-[#123F52]/10 bg-white p-3">
                <ToolIcon tool={x.tool} />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 text-sm font-bold text-[#123F52]">{x.tool.title}{x.isNew && <span className="rounded-full bg-[#D9F06F] px-1.5 py-0.5 text-[10px] font-bold text-[#123F52]">New for {first}</span>}</p>
                  <p className="text-xs text-[#5E767E]">Chosen {formatDate(x.date)} · {x.tool.suggestedSchedule}</p>
                </div>
                <Button variant="danger" className="!min-h-8 shrink-0 !px-2.5 !text-xs" title={`Remove ${x.tool.title}`}
                  onClick={() => dispatch({ type: "removeCarePlanItem", patientId: patient.id, itemId: x.itemId })}><Trash2 className="size-3.5" /> Remove</Button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <h3 className="font-display text-lg font-semibold text-[#123F52]">What's helping</h3>
        <p className="mt-0.5 text-xs text-[#5E767E]">Last 14 days. Feeling is {first}'s own 1 to 5 rating before and after.</p>
        {rows.length === 0 ? <div className="mt-3"><EmptyState>No lifestyle tools used yet.</EmptyState></div> : (
          <ul className="mt-3 space-y-2" data-testid="whats-helping">
            {rows.map((r) => {
              const t = toolById(r.toolId)!; const c = catColor(t.category);
              const todayEntry = logFor(state, patient.id, t.id).slice(-1)[0];
              return (
                <li key={r.toolId} data-tool={r.toolId} className="rounded-xl border border-[#123F52]/10 bg-white p-3">
                  <div className="flex items-center gap-3">
                    <ToolIcon tool={t} />
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 text-sm font-bold text-[#123F52]">{t.title}{planIds.includes(t.id) && <span className="rounded-full bg-[#E7F7F1] px-1.5 py-0.5 text-[10px] text-[#118985]">In plan</span>}</p>
                      <p className="text-xs text-[#5E767E]">
                        <span data-testid="uses">{r.uses} use{r.uses === 1 ? "" : "s"}</span> · {r.minutes} min
                        {r.streak > 1 && <> · <Flame className="inline size-3 text-[#E07A3F]" /> {r.streak} day streak</>}
                        {t.template === "counter" && todayEntry?.count !== undefined && <> · last {todayEntry.count} {t.counter?.unit}{isLimitTool(t) ? ` (limit ${t.counter?.dailyGoal})` : ""}</>}
                      </p>
                    </div>
                    {r.change !== null && r.rated < 3 && (
                      <div className="text-right"><p className="text-xs font-semibold text-[#7C8E93]">{r.rated} rating{r.rated === 1 ? "" : "s"} so far</p><p className="text-[10px] text-[#7C8E93]">average shown from 3</p></div>
                    )}
                    {r.change !== null && r.rated >= 3 && (
                      <div className="text-right">
                        <p className={`font-display text-lg font-semibold ${r.change > 0.2 ? "text-[#1E6F4A]" : "text-[#5E767E]"}`} data-testid="change">{formatChange(r.change)}</p>
                        <p className="text-[10px] text-[#7C8E93]">feels after, avg</p>
                      </div>
                    )}
                  </div>
                  <div className="mt-2 flex gap-[3px]" aria-label="Use by day, last 14 days">
                    {r.days.map((v, i) => <span key={i} className="h-2.5 flex-1 rounded-sm" style={{ background: v ? c : tint(c, 0.12) }} />)}
                  </div>
                  {r.change !== null && r.rated >= 3 && <p className="mt-1.5 text-[11px] text-[#7C8E93]">Feels on average {formatChange(r.change)} after ({r.rated} rated). An observation, not a cause.</p>}
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card>
        <h3 className="font-display flex items-center gap-2 text-lg font-semibold text-[#123F52]"><Wand2 className="size-4 text-[#7A5BB8]" /> Suggestions to consider</h3>
        <ul className="mt-3 space-y-2" data-testid="nd-suggestions">
          {suggestions.map((s) => (
            <li key={s.tool.id} className="flex items-center gap-3 rounded-xl border border-[#123F52]/10 bg-white p-3">
              <ToolIcon tool={s.tool} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-[#123F52]">{s.tool.title} <span className="font-semibold text-[#7C8E93]">· {EVIDENCE_LABEL[s.tool.evidence.level]}</span></p>
                <p className="text-xs text-[#5E767E]">{s.reason}</p>
              </div>
              <Button variant="secondary" className="!min-h-8 shrink-0 !px-3 !text-xs" onClick={() => add(s.tool)}><Plus className="size-3.5" /> Add to plan</Button>
            </li>
          ))}
          {suggestions.length === 0 && <EmptyState>No suggestions right now.</EmptyState>}
        </ul>
        <p className="mt-3 text-[11px] leading-relaxed text-[#7C8E93]">Demo rules based on recent check-ins. In PulseKey, suggestions will be AI-assisted and evidence-based. Only you see these; {first} sees a tool only once you add it.</p>
      </Card>

      <LibraryPicker planIds={planIds} onAdd={add} />
    </>
  );
}

function LibraryPicker({ planIds, onAdd }: { planIds: string[]; onAdd: (t: LifestyleTool) => void }) {
  const cats = LIFESTYLE_CATEGORIES.filter((c) => LIFESTYLE_TOOLS.some((t) => t.category === c.id));
  const [cat, setCat] = useState(cats[0]?.id ?? "sleep");
  const subs = (category(cat)?.subcategories ?? []).filter((s) => LIFESTYLE_TOOLS.some((t) => t.category === cat && t.subcategory === s.id));
  const [sub, setSub] = useState<string>("all");
  const tools = LIFESTYLE_TOOLS.filter((t) => t.category === cat && (sub === "all" || t.subcategory === sub));
  const [toolId, setToolId] = useState<string>("");
  const tool = tools.find((t) => t.id === toolId) ?? tools[0];
  const added = tool && planIds.includes(tool.id);

  return (
    <Card>
      <h3 className="font-display text-lg font-semibold text-[#123F52]">Add from lifestyle library</h3>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <div><label className={labelClass} htmlFor="ll-cat">Category</label>
          <select id="ll-cat" className={inputClass} value={cat} onChange={(e) => { setCat(e.target.value as typeof cat); setSub("all"); setToolId(""); }}>
            {cats.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select></div>
        <div><label className={labelClass} htmlFor="ll-sub">Subcategory</label>
          <select id="ll-sub" className={inputClass} value={sub} onChange={(e) => { setSub(e.target.value); setToolId(""); }}>
            <option value="all">All</option>
            {subs.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select></div>
        <div><label className={labelClass} htmlFor="ll-tool">Tool</label>
          <select id="ll-tool" className={inputClass} value={tool?.id ?? ""} onChange={(e) => setToolId(e.target.value)}>
            {tools.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
          </select></div>
      </div>
      {tool && (
        <div className="mt-3 rounded-xl p-3" style={{ background: tint(catColor(tool.category), 0.08) }}>
          <div className="flex items-start gap-3">
            <ToolIcon tool={tool} />
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-bold text-[#123F52]">{tool.title} <span className="text-xs font-semibold text-[#7C8E93]">· {subLabel(tool)} · {TEMPLATE_META[tool.template].label} · {tool.minutes} min</span></p>
              <p className="text-xs text-[#2F4F58]">{tool.hook}</p>
              <p className="mt-1 text-xs text-[#5E767E]"><span className="font-semibold">Schedule:</span> {tool.suggestedSchedule}</p>
              <p className="mt-1 text-[11px] text-[#7C8E93]"><span className="font-bold text-[#118985]">{EVIDENCE_LABEL[tool.evidence.level]}</span> · {tool.evidence.note}</p>
              {tool.cautions.length > 0 && <p className="mt-1 text-[11px] font-semibold text-[#7A5D0E]">Caution: {tool.cautions.join(" ")}</p>}
            </div>
          </div>
          <div className="mt-3 flex justify-end">
            <Button onClick={() => onAdd(tool)} disabled={added}>{added ? <><Check className="size-4" /> In plan</> : <><Plus className="size-4" /> Add to plan</>}</Button>
          </div>
        </div>
      )}
    </Card>
  );
}

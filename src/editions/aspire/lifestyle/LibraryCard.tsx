// Patient lifestyle library: ND recommendations, personalised suggestions, then browse by category.
import { useMemo, useState } from "react";
import { Flame, LayoutGrid, Sparkles, Timer, Wand2 } from "lucide-react";
import { DEMO_TODAY } from "../config";
import { useAspire } from "../store";
import { Card, Eyebrow } from "../ui";
import type { LifestyleCategoryId } from "./bankTypes";
import { LIFESTYLE_CATEGORIES, LIFESTYLE_TOOLS } from "./data";
import { catColor, catIcon, tint, ToolCard } from "./meta";
import { suggestTools } from "./personalise";
import { RunnerSheet } from "./Runners";
import { addDaysIso, logFor, streak, toolById } from "./stats";

export function LifestyleLibraryCard({ patientId, wide }: { patientId: string; wide: boolean }) {
  const { state } = useAspire();
  const [cat, setCat] = useState<LifestyleCategoryId | "all">("all");
  const [sub, setSub] = useState<string | "all">("all");
  const [open, setOpen] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const patient = state.patients.find((p) => p.id === patientId);
  const ndName = state.practitioners.find((p) => p.id === patient?.practitionerId)?.name.replace(/,.*$/, "") ?? "your ND";

  const planIds = Array.from(new Set((state.carePlans[patientId] ?? []).map((i) => i.lifestyleToolId).filter((x): x is string => !!x)));
  const recommended = planIds.map(toolById).filter((t): t is NonNullable<typeof t> => !!t);
  const suggestions = useMemo(() => suggestTools(state, patientId, 3), [state, patientId]);
  const log = logFor(state, patientId);
  const weekStart = addDaysIso(DEMO_TODAY, -7);
  const week = log.filter((e) => e.date > weekStart);
  const weekMin = week.reduce((a, e) => a + e.minutes, 0);
  const best = Math.max(0, ...planIds.concat(week.map((e) => e.toolId)).map((id) => streak(logFor(state, patientId, id))));

  const cats = LIFESTYLE_CATEGORIES.filter((c) => LIFESTYLE_TOOLS.some((t) => t.category === c.id));
  const active = cats.find((c) => c.id === cat);
  const subs = active ? active.subcategories.filter((s) => LIFESTYLE_TOOLS.some((t) => t.category === active.id && t.subcategory === s.id)) : [];
  const browse = LIFESTYLE_TOOLS.filter((t) => (cat === "all" || t.category === cat) && (sub === "all" || t.subcategory === sub));
  const visible = showAll ? browse : browse.slice(0, wide ? 6 : 4);
  const tool = open ? toolById(open) : undefined;
  const grid = `grid gap-2.5 ${wide ? "sm:grid-cols-2" : ""}`;

  return (
    <Card>
      <Eyebrow>Lifestyle library</Eyebrow>
      <h2 className="font-display mt-1 text-xl font-semibold text-[#123F52]">Small habits, tracked</h2>

      <div className="mt-3 grid grid-cols-3 gap-2" aria-label="This week">
        <Mini icon={<Timer className="size-4" />} value={`${weekMin}`} label="min this week" />
        <Mini icon={<LayoutGrid className="size-4" />} value={`${week.length}`} label="sessions" />
        <Mini icon={<Flame className="size-4 text-[#E07A3F]" />} value={`${best}`} label="day best streak" />
      </div>

      {recommended.length > 0 && (
        <section className="mt-5">
          <p className="flex items-center gap-1.5 text-xs font-bold text-[#118985]"><Sparkles className="size-3.5" /> Recommended by {ndName}</p>
          <div className={`mt-2 ${grid}`}>{recommended.map((t) => <ToolCard key={t.id} tool={t} onOpen={() => setOpen(t.id)} badge="In your plan" />)}</div>
        </section>
      )}

      {suggestions.length > 0 && (
        <section className="mt-5">
          <p className="flex items-center gap-1.5 text-xs font-bold text-[#7A5BB8]"><Wand2 className="size-3.5" /> You might like</p>
          <div className={`mt-2 ${grid}`}>{suggestions.map((s) => <ToolCard key={s.tool.id} tool={s.tool} reason={s.reason} onOpen={() => setOpen(s.tool.id)} />)}</div>
        </section>
      )}

      <section className="mt-5">
        <p className="text-xs font-bold text-[#5E767E]">Browse all</p>
        <div className="-mx-1 mt-2 flex gap-2 overflow-x-auto px-1 pb-1" role="tablist" aria-label="Categories">
          <Chip on={cat === "all"} color="#123F52" onClick={() => { setCat("all"); setSub("all"); setShowAll(false); }}>All</Chip>
          {cats.map((c) => { const Icon = catIcon(c.id); return (
            <Chip key={c.id} on={cat === c.id} color={catColor(c.id)} onClick={() => { setCat(c.id); setSub("all"); setShowAll(false); }}><Icon className="size-3.5" /> {c.label}</Chip>
          ); })}
        </div>
        {subs.length > 1 && active && (
          <div className="mt-2 flex flex-wrap gap-1.5" aria-label="Subcategories">
            <SubChip on={sub === "all"} color={catColor(active.id)} onClick={() => setSub("all")}>All {active.label.toLowerCase()}</SubChip>
            {subs.map((s) => <SubChip key={s.id} on={sub === s.id} color={catColor(active.id)} onClick={() => setSub(s.id)}>{s.label}</SubChip>)}
          </div>
        )}
        <div className={`mt-3 ${grid}`}>{visible.map((t) => <ToolCard key={t.id} tool={t} onOpen={() => setOpen(t.id)} badge={planIds.includes(t.id) ? "In your plan" : undefined} />)}</div>
        {browse.length > visible.length && (
          <button type="button" onClick={() => setShowAll(true)} className="mt-3 text-sm font-bold text-[#147D79]">Show all {browse.length}</button>
        )}
      </section>

      {tool && <RunnerSheet tool={tool} patientId={patientId} ndName={ndName} recommended={planIds.includes(tool.id)} onClose={() => setOpen(null)} />}
    </Card>
  );
}

function Mini({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <div className="rounded-xl bg-[#F5F8F6] px-2.5 py-2">
      <p className="flex items-center gap-1.5 text-[#118985]">{icon}<span className="font-display text-lg font-semibold text-[#123F52]">{value}</span></p>
      <p className="text-[10px] font-semibold text-[#7C8E93]">{label}</p>
    </div>
  );
}

function Chip({ on, color, onClick, children }: { on: boolean; color: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" role="tab" aria-selected={on} onClick={onClick}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition ${on ? "text-white shadow-sm" : "bg-white hover:bg-[#F5F8F6]"}`}
      style={on ? { background: color, borderColor: color } : { borderColor: tint(color, 0.3), color }}>{children}</button>
  );
}

function SubChip({ on, color, onClick, children }: { on: boolean; color: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className="rounded-lg px-2.5 py-1 text-[11px] font-bold transition"
      style={on ? { background: tint(color, 0.18), color } : { background: "#EEF2F1", color: "#5E767E" }}>{children}</button>
  );
}

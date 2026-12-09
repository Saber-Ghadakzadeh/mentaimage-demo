// Patient "Your tools": only the lifestyle tools and wellness exercises the ND has chosen.
// Tools chosen since the last visit carry a "New" badge.
import { useMemo, useState } from "react";
import { Flame, LayoutGrid, Sparkles, Timer } from "lucide-react";
import { DEMO_TODAY, WELLNESS_TOOLS } from "../config";
import { useAspire } from "../store";
import { wellnessUsage } from "../summary";
import { Card, EmptyState, Eyebrow } from "../ui";
import { WellnessDialog, WellnessRow } from "../patient/WellnessToolsCard";
import { ToolCard } from "./meta";
import { RunnerSheet } from "./Runners";
import { chosenTools } from "./selection";
import { addDaysIso, logFor, streak, toolById } from "./stats";

export function YourToolsCard({ patientId, wide }: { patientId: string; wide: boolean }) {
  const { state } = useAspire();
  const [open, setOpen] = useState<string | null>(null);
  const [openWellness, setOpenWellness] = useState<string | null>(null);
  const patient = state.patients.find((p) => p.id === patientId);
  const ndName = state.practitioners.find((p) => p.id === patient?.practitionerId)?.name.replace(/,.*$/, "") ?? "your ND";

  const chosen = useMemo(() => chosenTools(state, patientId), [state, patientId]);
  const planIds = chosen.lifestyle.map((x) => x.tool.id);
  const usage = wellnessUsage(state, patientId, 7);
  const log = logFor(state, patientId);
  const weekStart = addDaysIso(DEMO_TODAY, -7);
  const week = log.filter((e) => e.date > weekStart);
  const weekMin = week.reduce((a, e) => a + e.minutes, 0);
  const best = Math.max(0, ...planIds.concat(week.map((e) => e.toolId)).map((id) => streak(logFor(state, patientId, id))));

  const tool = open ? toolById(open) : undefined;
  const wTool = WELLNESS_TOOLS.find((t) => t.id === openWellness);
  const grid = `grid gap-2.5 ${wide ? "sm:grid-cols-2" : ""}`;
  const newLine = chosen.newCount > 0
    ? `${chosen.newCount} new from ${ndName} ${chosen.cutoff.sinceVisit ? "since your last visit" : "this week"}`
    : null;

  return (
    <Card>
      <Eyebrow>Lifestyle library</Eyebrow>
      <h2 className="font-display mt-1 text-xl font-semibold text-[#123F52]">Your tools from {ndName}</h2>

      <div className="mt-3 grid grid-cols-3 gap-2" aria-label="This week">
        <Mini icon={<Timer className="size-4" />} value={`${weekMin}`} label="min this week" />
        <Mini icon={<LayoutGrid className="size-4" />} value={`${week.length}`} label="sessions" />
        <Mini icon={<Flame className="size-4 text-[#E07A3F]" />} value={`${best}`} label="day best streak" />
      </div>

      {chosen.total === 0 && <div className="mt-4"><EmptyState>Your ND will choose your tools at your next visit.</EmptyState></div>}

      {newLine && <p data-testid="new-line" className="mt-4 flex items-center gap-1.5 text-xs font-bold text-[#118985]"><Sparkles className="size-3.5" /> {newLine}</p>}

      {chosen.lifestyle.length > 0 && (
        <section className="mt-3" data-testid="your-lifestyle-tools">
          <p className="text-xs font-bold text-[#5E767E]">Habits</p>
          <div className={`mt-2 ${grid}`}>{chosen.lifestyle.map((x) => <ToolCard key={x.tool.id} tool={x.tool} isNew={x.isNew} onOpen={() => setOpen(x.tool.id)} />)}</div>
        </section>
      )}

      {chosen.wellness.length > 0 && (
        <section className="mt-5" data-testid="your-wellness-tools">
          <p className="text-xs font-bold text-[#5E767E]">Short exercises</p>
          <div className={`mt-2 grid gap-2 ${wide ? "sm:grid-cols-2" : ""}`}>
            {chosen.wellness.map((x) => <WellnessRow key={x.tool.id} tool={x.tool} isNew={x.isNew} uses={usage.byTool.get(x.tool.id)?.uses} onOpen={() => setOpenWellness(x.tool.id)} />)}
          </div>
        </section>
      )}

      {tool && <RunnerSheet tool={tool} patientId={patientId} ndName={ndName} recommended={planIds.includes(tool.id)} onClose={() => setOpen(null)} />}
      {wTool && <WellnessDialog tool={wTool} patientId={patientId} ndName={ndName} onClose={() => setOpenWellness(null)} />}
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

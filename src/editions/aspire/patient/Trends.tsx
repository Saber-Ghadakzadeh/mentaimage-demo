// Small self-reported trend charts per measure (recharts). Labels come from measureLabel so wording edits apply.
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { MEASURES } from "../config";
import { measureLabel, selectProgram, useAspire } from "../store";
import { trendSeries } from "../summary";
import type { MeasureId } from "../types";
import { Card, EmptyState, Eyebrow, SimulatedTag, formatDate } from "../ui";

export function TrendsCard({ patientId, wide }: { patientId: string; wide: boolean }) {
  const { state } = useAspire();
  const program = selectProgram(state, patientId);
  const series = trendSeries(state, patientId);
  const enabled = new Set((program?.questions ?? []).filter((q) => q.enabled && q.measureId).map((q) => q.measureId!));
  const measures = (Object.keys(MEASURES) as MeasureId[]).filter((m) => enabled.has(m) && series.some((row) => typeof (row as Record<string, unknown>)[m] === "number"));

  return (
    <Card>
      <div className="flex items-start justify-between gap-2">
        <div>
          <Eyebrow>My progress</Eyebrow>
          <h2 className="font-display mt-1 text-xl font-semibold text-[#123F52]">How things have been going</h2>
        </div>
        <SimulatedTag>Self-reported</SimulatedTag>
      </div>
      <p className="mt-1 text-sm text-[#5E767E]">From your own check-ins. Your practitioner reviews these with you at visits.</p>
      {measures.length === 0 ? (
        <div className="mt-4"><EmptyState>Your trends will appear after a few check-ins.</EmptyState></div>
      ) : (
        <div className={`mt-4 grid gap-3 ${wide ? "sm:grid-cols-2 lg:grid-cols-3" : ""}`}>
          {measures.map((m) => {
            const def = MEASURES[m];
            const points = series.filter((row) => typeof (row as Record<string, unknown>)[m] === "number");
            const last = (points[points.length - 1] as Record<string, unknown> | undefined)?.[m] as number | undefined;
            const label = measureLabel(state, m);
            return (
              <div key={m} className="rounded-2xl border border-[#123F52]/10 bg-[#FAFCFB] p-3">
                <div className="flex items-baseline justify-between">
                  <p className="text-sm font-bold text-[#123F52]">{label}</p>
                  <p className="text-sm text-[#5E767E]">Latest <span className="font-bold text-[#123F52]">{last}{def.unit ?? `/${def.max}`}</span></p>
                </div>
                {def.direction === "lower_better" && <p className="text-[11px] text-[#7C8E93]">Lower means less {label.toLowerCase()}</p>}
                <div className="mt-1 h-24" role="img" aria-label={`${label} trend, ${points.length} check-ins, latest ${last}`}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={points} margin={{ top: 6, right: 6, bottom: 0, left: -28 }}>
                      <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#7C8E93" }} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={24} />
                      <YAxis domain={[def.min, def.max]} tick={{ fontSize: 10, fill: "#7C8E93" }} tickLine={false} axisLine={false} width={40} tickCount={3} />
                      <Tooltip
                        formatter={(v) => [`${v}${def.unit ?? ""}`, label]}
                        labelFormatter={(_l, payload) => { const d = payload?.[0]?.payload?.date as string | undefined; return d ? formatDate(d) : ""; }}
                        contentStyle={{ borderRadius: 12, border: "1px solid rgba(18,63,82,0.12)", fontSize: 12 }} />
                      <Line type="monotone" dataKey={m} stroke={def.color} strokeWidth={2.5} dot={false} isAnimationActive={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}

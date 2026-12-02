// One combined trend chart (dark glass card), like the original practitioner dashboard.
// Shows the presenting concern plus any measure flagged in the cross-symptom summary;
// other measures can be toggled on. Data is derived from the store on every render.
import { useState } from "react";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { SUMMARY_MEASURES } from "../config";
import { addDays } from "../seed";
import { measureLabel, useAspire } from "../store";
import { trendSeries, type PatientSummary } from "../summary";
import type { MeasureId, Patient } from "../types";
import { formatDate } from "../ui";

const DARK_COLORS: Record<MeasureId, string> = {
  bowelRegularity: "#7FE0A8", digestion: "#8AE2DC", energy: "#FFD19D", sleepQuality: "#B7C8FF",
  sleepHours: "#B7C8FF", mood: "#D6CBFF", stress: "#FFB5A5",
};

export function ProgressChart({ patient, summary }: { patient: Patient; summary: PatientSummary }) {
  const { state } = useAspire();
  const defaults = [patient.primaryMeasure, ...(summary.crossSymptom?.measures ?? [])];
  const [shown, setShown] = useState<MeasureId[]>(Array.from(new Set(defaults)));
  const data = trendSeries(state, patient.id, addDays(summary.period.start, -10));
  const lastVisitTick = data.find((d) => d.date >= patient.lastVisit)?.date;
  const toggle = (m: MeasureId) => setShown((cur) => (cur.includes(m) ? (cur.length > 1 ? cur.filter((x) => x !== m) : cur) : [...cur, m]));

  return (
    <div>
      <div className="h-[260px] sm:h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
            <CartesianGrid stroke="rgba(255,255,255,.08)" vertical={false} />
            <XAxis dataKey="date" tickFormatter={(d: string) => formatDate(d)} tick={{ fill: "rgba(255,255,255,.45)", fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={24} />
            <YAxis domain={[0, 10]} ticks={[0, 5, 10]} tick={{ fill: "rgba(255,255,255,.4)", fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip labelFormatter={(d) => formatDate(String(d))} contentStyle={{ background: "#07384D", border: "1px solid rgba(255,255,255,.15)", borderRadius: 12, color: "#fff", fontSize: 12 }} />
            {lastVisitTick && <ReferenceLine x={lastVisitTick} stroke="rgba(255,255,255,.45)" strokeDasharray="4 4" label={{ value: "Last visit", fill: "rgba(255,255,255,.6)", fontSize: 11, position: "insideTopLeft" }} />}
            {shown.map((m) => (
              <Line key={m} isAnimationActive={false} type="monotone" dataKey={m} name={measureLabel(state, m)} stroke={m === patient.primaryMeasure ? "#D9F06F" : DARK_COLORS[m]}
                strokeWidth={m === patient.primaryMeasure ? 3 : 2.5} dot={false} connectNulls />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {SUMMARY_MEASURES.filter((m) => data.some((d) => typeof (d as Record<string, unknown>)[m] === "number")).map((m) => {
          const on = shown.includes(m);
          const color = m === patient.primaryMeasure ? "#D9F06F" : DARK_COLORS[m];
          return (
            <button key={m} onClick={() => toggle(m)} aria-pressed={on}
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${on ? "border-white/30 bg-white/12 text-white" : "border-white/10 text-white/45 hover:text-white/75"}`}>
              <i className="h-0.5 w-4 rounded" style={{ backgroundColor: on ? color : "rgba(255,255,255,.3)" }} />
              {measureLabel(state, m)}{m === "stress" ? " (lower is better)" : ""}{m === patient.primaryMeasure ? " · presenting" : ""}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-[11px] text-white/40">Self-reported, 0 to 10. Tap a measure to show or hide it.</p>
    </div>
  );
}

// Small-multiple trend charts per measure, plus check-in completion timeline and adherence by item.
import { useMemo } from "react";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { DEMO_TODAY, MEASURES, SUMMARY_MEASURES } from "../config";
import { addDays, daysBetween } from "../seed";
import { measureLabel, useAspire } from "../store";
import { CHANGE_LABEL, CHANGE_TONE, patientCheckIns, trendSeries, type PatientSummary } from "../summary";
import type { Patient } from "../types";
import { Card, formatDate, TONE_CLASS } from "../ui";
import { SectionTitle } from "./shared";

const offsetToDate = (x: number) => formatDate(addDays(DEMO_TODAY, x));

export function TrendCharts({ patient, summary }: { patient: Patient; summary: PatientSummary }) {
  const { state } = useAspire();
  const contextStart = addDays(summary.period.start, -10); // include the baseline window for context
  const series = useMemo(
    () => trendSeries(state, patient.id, contextStart).map((row) => ({ ...row, x: daysBetween(DEMO_TODAY, row.date) })),
    [state, patient.id, contextStart],
  );
  const domain: [number, number] = [daysBetween(DEMO_TODAY, contextStart), 0];
  const visitX = daysBetween(DEMO_TODAY, patient.lastVisit);
  const showVisit = visitX >= domain[0];

  return (
    <Card>
      <SectionTitle aside={<span>Dashed line = last visit ({formatDate(patient.lastVisit)}) · charts include the 10 days before the period</span>}>Trends</SectionTitle>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {SUMMARY_MEASURES.map((id) => {
          const mc = summary.measures.find((m) => m.measureId === id);
          const def = MEASURES[id];
          const hasData = series.some((r) => typeof (r as Record<string, unknown>)[id] === "number");
          return (
            <div key={id} className={`rounded-xl border p-3 ${mc?.isPresentingConcern ? "border-[#123F52]/25" : "border-[#123F52]/10"}`}>
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-xs font-bold text-[#123F52]">{measureLabel(state, id)}{mc?.isPresentingConcern ? " · presenting" : ""}</p>
                {mc && <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${TONE_CLASS[CHANGE_TONE[mc.category]]}`}>{CHANGE_LABEL[mc.category]}</span>}
              </div>
              <p className="text-[10px] text-[#7C8E93]">{mc && mc.baseline !== null && mc.recent !== null ? `Baseline ${mc.baseline} · recent ${mc.recent} (${def.min}-${def.max}${def.direction === "lower_better" ? ", lower is better" : ""})` : `${def.min}-${def.max} scale`}</p>
              <div className="mt-1 h-28">
                {hasData ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={series} margin={{ top: 6, right: 6, bottom: 0, left: -28 }}>
                      <CartesianGrid stroke="#123F52" strokeOpacity={0.06} vertical={false} />
                      <XAxis dataKey="x" type="number" domain={domain} tickFormatter={offsetToDate} tick={{ fontSize: 9, fill: "#7C8E93" }} tickCount={4} axisLine={false} tickLine={false} />
                      <YAxis domain={[def.min, def.max]} tick={{ fontSize: 9, fill: "#7C8E93" }} tickCount={3} axisLine={false} tickLine={false} />
                      <Tooltip labelFormatter={(x) => offsetToDate(Number(x))} formatter={(v) => [v as number, measureLabel(state, id)]} contentStyle={{ fontSize: 11, borderRadius: 8 }} />
                      {showVisit && <ReferenceLine x={visitX} stroke="#123F52" strokeDasharray="3 3" strokeOpacity={0.5} />}
                      <Line type="monotone" dataKey={id} stroke={def.color} strokeWidth={2} dot={{ r: 2 }} connectNulls isAnimationActive={false} />
                    </LineChart>
                  </ResponsiveContainer>
                ) : <p className="pt-8 text-center text-[11px] text-[#9AAAB0]">Not tracked in this program</p>}
              </div>
            </div>
          );
        })}
      </div>
      <CompletionAndAdherence patient={patient} summary={summary} />
    </Card>
  );
}

function CompletionAndAdherence({ patient, summary }: { patient: Patient; summary: PatientSummary }) {
  const { state } = useAspire();
  const slots = patientCheckIns(state, patient.id).filter((c) => c.date > summary.period.start && c.date <= DEMO_TODAY);
  const style = { completed: "bg-[#17A7A3]", missed: "border-2 border-[#B64A3C] bg-white", upcoming: "border-2 border-dashed border-[#7C8E93] bg-white" } as const;
  return (
    <div className="mt-4 grid gap-4 border-t border-[#123F52]/10 pt-4 md:grid-cols-2">
      <div>
        <p className="text-xs font-bold text-[#123F52]">Check-in completion · {summary.checkInsCompleted}/{summary.checkInsScheduled}</p>
        <div className="mt-2 flex flex-wrap gap-1.5" role="list">
          {slots.map((c) => (
            <span key={c.id} role="listitem" title={`${formatDate(c.date)}: ${c.status}`} className={`size-3.5 rounded-full ${style[c.status]}`} />
          ))}
        </div>
        <p className="mt-2 text-[10px] text-[#7C8E93]">Filled = completed · red ring = missed{summary.missedDates.length ? ` (${summary.missedDates.map((d) => formatDate(d)).join(", ")})` : ""} · dashed = due today</p>
      </div>
      <div>
        <p className="text-xs font-bold text-[#123F52]">Adherence (self-reported) · {summary.adherencePct === null ? "not logged" : `${summary.adherencePct}%`}</p>
        <ul className="mt-2 space-y-1.5">
          {summary.adherenceDetail.map((a) => {
            const pct = a.logged ? Math.round((a.taken / a.logged) * 100) : 0;
            return (
              <li key={a.carePlanItemId}>
                <div className="flex justify-between text-[11px] text-[#5E767E]"><span>{a.title}</span><span>{a.taken}/{a.logged} logged as taken</span></div>
                <div className="mt-0.5 h-1.5 rounded-full bg-[#EEF2F1]"><div className="h-1.5 rounded-full bg-[#17A7A3]" style={{ width: `${pct}%` }} /></div>
              </li>
            );
          })}
          {summary.adherenceDetail.length === 0 && <li className="text-[11px] text-[#9AAAB0]">No items set to track adherence.</li>}
        </ul>
      </div>
    </div>
  );
}

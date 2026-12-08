// "Today" view: summary first, detail on demand.
// Left: selected patient's combined trend + priority list. Right: since-last-visit summary.
// Follow-ups, care plan and the full data live in a side drawer.
import { useMemo, useState } from "react";
import { BellPlus, ChevronDown, Leaf, ChevronRight, ClipboardList, Database, HeartPulse, Sparkles, TriangleAlert, X } from "lucide-react";
import { formatDate } from "../ui";
import { DEMO_TODAY } from "../config";
import { addDays } from "../seed";
import { InfoButton } from "../../../app/components/InfoPopup";
import { ASPIRE_INFO } from "../info";
import { MEASURES } from "../config";
import { measureLabel, selectProgram, useAspire } from "../store";
import { CHANGE_LABEL, CHANGE_TONE, PERIOD_LABEL, pulseKeyStatus, summarizePatient, wellnessUsage, type PatientSummary, type PeriodKey } from "../summary";
import type { Patient } from "../types";
import { CarePlanPanel } from "./CarePlanPanel";
import { EvidenceTable } from "./EvidenceTable";
import { FollowUpsPanel } from "./FollowUpsPanel";
import { PulseKeyCard } from "./PatientHeader";
import type { PatientRow } from "./shared";
import { ProgressChart } from "./ProgressChart";
import { PERIOD_KEYS } from "./shared";
import { TrendCharts } from "./TrendCharts";
import { WellnessPanel } from "./WellnessPanel";
import { LifestylePanel } from "./LifestylePanel";
import { whatsHelping } from "../lifestyle/stats";

const TONE_DOT = { good: "bg-[#2FA36B]", neutral: "bg-[#D2A21C]", bad: "bg-[#C95B4B]", muted: "bg-[#A8B5B8]" } as const;
const TONE_TEXT = { good: "text-[#1E6F4A]", neutral: "text-[#7A5D0E]", bad: "text-[#A03E31]", muted: "text-[#66787D]" } as const;

type DrawerKind = "followups" | "careplan" | "wellness" | "lifestyle" | "data" | null;

export function TodayView({ rows, selectedId, period, onSelect, onPeriod }: {
  rows: PatientRow[]; selectedId: string | null; period: PeriodKey; onSelect: (id: string) => void; onPeriod: (k: PeriodKey) => void;
}) {
  const { state } = useAspire();
  const patient = state.patients.find((p) => p.id === selectedId);
  if (!patient) return <p className="text-white/60">No patients for this practitioner.</p>;
  return (
    // DOM order chart -> summary -> list (phone); on desktop the summary sits in a right column.
    <>
    <Appointments rows={rows} selectedId={patient.id} onSelect={onSelect} />
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_400px] xl:items-start">
      <div className="min-w-0 xl:col-start-1 xl:row-start-1"><PatientChartCard key={patient.id} patient={patient} rows={rows} period={period} onSelect={onSelect} onPeriod={onPeriod} /></div>
      <div className="min-w-0 xl:col-start-2 xl:row-span-2 xl:row-start-1"><SummaryPanel key={`${patient.id}-${period}`} patient={patient} period={period} /></div>
      <div className="min-w-0 xl:col-start-1 xl:row-start-2"><PriorityList rows={rows} selectedId={patient.id} onSelect={onSelect} /></div>
    </div>
    </>
  );
}

function PatientChartCard({ patient, rows, period, onSelect, onPeriod }: { patient: Patient; rows: PatientRow[]; period: PeriodKey; onSelect: (id: string) => void; onPeriod: (k: PeriodKey) => void }) {
  const { state } = useAspire();
  const summary = useMemo(() => summarizePatient(state, patient.id, period), [state, patient.id, period]);
  return (
    <section className="rounded-[30px] border border-white/15 bg-white/10 p-5 shadow-2xl shadow-[#052D3B]/15 backdrop-blur-2xl sm:p-7">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#D9F06F]">Selected patient</p>
          <h2 className="font-display mt-1 text-3xl font-semibold">{patient.name}</h2>
          <p className="mt-1 text-sm text-white/60">Presenting concern: {patient.presentingConcern} · last visit {formatDate(patient.lastVisit)} · next visit {formatDate(patient.nextVisit)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="sr-only" htmlFor="patient-select">Patient</label>
          <select id="patient-select" value={patient.id} onChange={(e) => onSelect(e.target.value)}
            className="rounded-xl border border-white/15 bg-[#073E52]/70 px-3 py-2 text-sm font-semibold text-white focus:outline-none">
            {rows.map((r) => <option key={r.patient.id} value={r.patient.id}>{r.patient.name}</option>)}
          </select>
          <label className="sr-only" htmlFor="period-select">Period</label>
          <select id="period-select" value={period} onChange={(e) => onPeriod(e.target.value as PeriodKey)}
            className="rounded-xl border border-white/15 bg-[#073E52]/70 px-3 py-2 text-sm font-semibold text-white focus:outline-none">
            {PERIOD_KEYS.map((k) => <option key={k} value={k}>{PERIOD_LABEL[k]}</option>)}
          </select>
        </div>
      </div>
      <ProgressChart key={`${patient.id}-${period}`} patient={patient} summary={summary} />
    </section>
  );
}

/** Today's and tomorrow's appointments, so the ND can review each patient before the visit. */
function Appointments({ rows, selectedId, onSelect }: { rows: PatientRow[]; selectedId: string; onSelect: (id: string) => void }) {
  const { state } = useAspire();
  const tomorrow = addDays(DEMO_TODAY, 1);
  const days = [
    { label: "Today", date: DEMO_TODAY },
    { label: "Tomorrow", date: tomorrow },
  ].map((d) => ({ ...d, items: rows.filter((r) => r.patient.nextVisit === d.date).sort((a, b) => (a.patient.nextVisitTime ?? "").localeCompare(b.patient.nextVisitTime ?? "")) }));
  const multiND = new Set(rows.map((r) => r.patient.practitionerId)).size > 1;
  return (
    <section className="mb-5 rounded-[30px] border border-white/15 bg-white/10 p-5 backdrop-blur-2xl sm:p-6">
      <h2 className="font-display flex items-center gap-2 text-2xl font-semibold">Appointments <InfoButton info={ASPIRE_INFO.appointments} dark /></h2>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {days.map((d) => (
          <div key={d.label} className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#D9F06F]">{d.label} · {formatDate(d.date, { weekday: "short", month: "short", day: "numeric" })}</p>
            {d.items.length === 0 ? <p className="mt-2 text-sm text-white/45">No appointments.</p> : (
              <ul className="mt-2 space-y-2">
                {d.items.map(({ patient, summary }) => {
                  const chips = rowChips(summary, pulseKeyStatus(state, patient.id).overdue);
                  const active = patient.id === selectedId;
                  return (
                    <li key={patient.id}>
                      <button onClick={() => onSelect(patient.id)} className={`flex w-full min-w-0 items-center gap-3 rounded-2xl border px-3 py-2.5 text-left transition ${active ? "border-white/30 bg-white/15" : "border-white/10 hover:bg-white/8"}`}>
                        <span className="w-12 shrink-0 font-display text-lg font-semibold">{patient.nextVisitTime ?? ""}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold">{patient.name}</span>
                          <span className="block truncate text-xs text-white/50">{patient.presentingConcern}{multiND ? ` · ${state.practitioners.find((p) => p.id === patient.practitionerId)?.name.replace(/,.*$/, "")}` : ""}</span>
                        </span>
                        <span className="hidden shrink-0 text-[11px] font-bold sm:block">{chips.length ? <span className="rounded-full bg-[#D9F06F]/15 px-2.5 py-1 text-[#E8F79D]">{chips.length} to review</span> : <span className="text-white/40">Nothing new</span>}</span>
                        <ChevronRight className="size-4 shrink-0 text-white/40" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

function rowChips(s: PatientSummary, pulseKeyOverdue: boolean): Array<{ text: string; tone: "bad" | "good" | "muted" }> {
  const chips: Array<{ text: string; tone: "bad" | "good" | "muted" }> = [];
  if (s.openConcerns.length) chips.push({ text: `${s.openConcerns.length} concern to review`, tone: "bad" });
  if (s.crossSymptom) chips.push({ text: "Change outside presenting concern", tone: "good" });
  if (pulseKeyOverdue) chips.push({ text: "PulseKey due", tone: "muted" });
  return chips;
}

function PriorityList({ rows, selectedId, onSelect }: { rows: PatientRow[]; selectedId: string; onSelect: (id: string) => void }) {
  const { state } = useAspire();
  const chipClass = { bad: "bg-[#FFB5A5]/20 text-[#FFD3C9]", good: "bg-[#D9F06F]/15 text-[#E8F79D]", muted: "bg-white/10 text-white/60" } as const;
  return (
    <section className="rounded-[30px] border border-white/15 bg-white/10 p-5 backdrop-blur-2xl sm:p-7">
      <h2 className="font-display flex items-center gap-2 text-2xl font-semibold">Requires attention or follow-up <InfoButton info={ASPIRE_INFO.priority} dark /></h2>
      <p className="mt-1 text-sm text-white/55">Patients with something new since their last visit appear first.</p>
      <div className="mt-5 divide-y divide-white/10">
        {rows.map(({ patient, summary }) => {
          const chips = rowChips(summary, pulseKeyStatus(state, patient.id).overdue);
          const active = patient.id === selectedId;
          return (
            <button key={patient.id} onClick={() => onSelect(patient.id)}
              className={`flex w-full items-center gap-4 px-2 py-3.5 text-left transition first:pt-1 ${active ? "rounded-2xl bg-white/10" : "hover:bg-white/5"}`}>
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#D9F06F]/90 text-xs font-bold text-[#123F52]">{patient.initials}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{patient.name}</span>
                <span className="block truncate text-xs text-white/50">{patient.presentingConcern} · {summary.checkInsCompleted}/{summary.checkInsScheduled} check-ins</span>
              </span>
              <span className="hidden flex-wrap justify-end gap-1.5 sm:flex">
                {chips.length ? chips.map((c) => <span key={c.text} className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${chipClass[c.tone]}`}>{c.text}</span>)
                  : <span className="text-[11px] text-white/40">Nothing new</span>}
              </span>
              <ChevronRight className="size-4 shrink-0 text-white/40" />
            </button>
          );
        })}
      </div>
    </section>
  );
}

function SummaryPanel({ patient, period }: { patient: Patient; period: PeriodKey }) {
  const { state, dispatch } = useAspire();
  const [drawer, setDrawer] = useState<DrawerKind>(null);
  const summary = useMemo(() => summarizePatient(state, patient.id, period), [state, patient.id, period]);
  const program = selectProgram(state, patient.id);
  const scheduledFollowUps = program?.followUps.filter((f) => f.status === "scheduled").length ?? 0;
  const carePlanCount = state.carePlans[patient.id]?.length ?? 0;
  const lines = summary.measures.filter((m) => m.category !== "not_enough_data" || m.isPresentingConcern);
  const quote = summary.unexpectedChanges[summary.unexpectedChanges.length - 1];
  const pk = pulseKeyStatus(state, patient.id);
  const wellness = wellnessUsage(state, patient.id, 30);

  return (
    <aside className="min-w-0 self-start rounded-[30px] bg-[#F4F7EB] p-5 text-[#123F4D] shadow-2xl shadow-[#052D3B]/20 sm:p-6">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#147D79]">{PERIOD_LABEL[period]}</p>
      <h3 className="font-display mt-1 flex items-center gap-2 text-2xl font-semibold">What changed <InfoButton info={ASPIRE_INFO.whatChanged} /></h3>
      <p className="mt-1 text-xs text-[#62777D]">{formatDate(summary.period.start)} to {formatDate(summary.period.end)} · patient-reported</p>

      <ul className="mt-4 divide-y divide-[#123F52]/8">
        {lines.map((m) => {
          const tone = CHANGE_TONE[m.category];
          return (
            <li key={m.measureId} className="flex items-center justify-between gap-3 py-2.5">
              <span className="flex items-center gap-2.5 text-sm font-semibold">
                <i className={`size-2 rounded-full ${TONE_DOT[tone]}`} />{m.label}
                {m.isPresentingConcern && <span className="rounded bg-[#123F52]/8 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#5E767E]">Presenting</span>}
              </span>
              <span className={`text-sm font-bold ${TONE_TEXT[tone]}`}>{CHANGE_LABEL[m.category]}</span>
            </li>
          );
        })}
        <li className="flex items-center justify-between py-2.5 text-sm font-semibold"><span className="flex items-center gap-1.5 pl-[18px]">Supplement adherence <InfoButton info={ASPIRE_INFO.adherence} /></span><span className="font-bold">{summary.adherencePct === null ? "Not logged" : `${summary.adherencePct}%`}</span></li>
        <li className="flex items-center justify-between py-2.5 text-sm font-semibold"><span className="flex items-center gap-1.5 pl-[18px]">Check-ins completed <InfoButton info={ASPIRE_INFO.checkIns} /></span><span className="font-bold">{summary.checkInsCompleted} of {summary.checkInsScheduled}</span></li>
        <li className="flex items-center justify-between py-2.5 text-sm font-semibold"><span className="flex items-center gap-1.5 pl-[18px]">PulseKey weekly minimum <InfoButton info={ASPIRE_INFO.pulseKeyWeekly} /></span><span className={`font-bold ${pk.overdue ? "text-[#A03E31]" : "text-[#1E6F4A]"}`}>{pk.overdue || !pk.lastDate ? "Due now" : `Met · last ${formatDate(pk.lastDate)}`}</span></li>
      </ul>

      {summary.crossSymptom && (
        <div className="mt-4 rounded-2xl border border-[#17A7A3]/25 bg-white p-4">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#147D79]"><Sparkles className="size-3.5" /> Change outside the presenting concern <InfoButton info={ASPIRE_INFO.crossSymptom} /></p>
          <p className="font-display mt-1.5 text-lg font-semibold leading-snug">{summary.crossSymptom.headline}</p>
          {quote && <p className="mt-2 text-sm italic text-[#557078]">"{quote.unexpectedChange}" <span className="not-italic text-[#8A9BA0]">({formatDate(quote.date)})</span></p>}
          <p className="mt-2 text-[11px] font-semibold text-[#7C8E93]">Observation only. Does not indicate cause.</p>
        </div>
      )}

      {summary.openConcerns.map((c) => (
        <div key={c.id} className="mt-3 rounded-2xl border border-[#C95B4B]/25 bg-[#FBE9E6] p-4">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#A03E31]"><TriangleAlert className="size-3.5" /> Concern to review · {formatDate(c.date)}</p>
          <p className="mt-1.5 text-sm text-[#5F2922]">"{c.concern}"</p>
          <div className="mt-3 flex items-center justify-between gap-3">
            <p className="text-[11px] text-[#8A5A52]">Follow up through your usual clinic process.</p>
            <button onClick={() => dispatch({ type: "markConcernReviewed", checkInId: c.id })} className="shrink-0 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-[#A03E31] hover:bg-[#FFF5F3]">Mark reviewed</button>
          </div>
        </div>
      ))}

      <div className="mt-5 grid gap-2">
        <DrawerButton icon={BellPlus} label="Remind me to ask" meta={scheduledFollowUps ? `${scheduledFollowUps} scheduled` : "Add a question for a future check-in"} onClick={() => setDrawer("followups")} />
        <DrawerButton icon={ClipboardList} label="Care plan & products" meta={`${carePlanCount} items`} onClick={() => setDrawer("careplan")} />
        <DrawerButton icon={Leaf} label="Lifestyle library" meta={lifestyleMeta(state, patient.id)} onClick={() => setDrawer("lifestyle")} />
        <DrawerButton icon={HeartPulse} label="Wellness tools" meta={`${wellness.recommendedCount} recommended · ${wellness.total} uses in 30 days`} onClick={() => setDrawer("wellness")} />
        <DrawerButton icon={Database} label="All trends, data & score checks" meta="Check-ins behind this summary, PulseKey, visit scores" onClick={() => setDrawer("data")} />
      </div>
      <p className="mt-4 text-[11px] leading-relaxed text-[#7C8E93]">{program?.name} · {MEASURES[patient.primaryMeasure] ? measureLabel(state, patient.primaryMeasure) : ""} is the presenting measure. Not a diagnosis; summaries are calculated from self-reported check-ins.</p>

      {drawer && <Drawer patient={patient} summary={summary} kind={drawer} onClose={() => setDrawer(null)} onSwitch={setDrawer} />}
    </aside>
  );
}

function lifestyleMeta(state: ReturnType<typeof useAspire>["state"], patientId: string) {
  const inPlan = (state.carePlans[patientId] ?? []).filter((i) => i.lifestyleToolId).length;
  const uses = whatsHelping(state, patientId, 14).reduce((a, r) => a + r.uses, 0);
  return `${inPlan} in plan · ${uses} uses in 14 days`;
}

function DrawerButton({ icon: Icon, label, meta, onClick }: { icon: typeof BellPlus; label: string; meta: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex w-full min-w-0 items-center gap-3 rounded-2xl border border-[#123F52]/10 bg-white px-4 py-3 text-left transition hover:border-[#17A7A3]/40">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#E7F7F1] text-[#118985]"><Icon className="size-4" /></span>
      <span className="min-w-0 flex-1"><span className="block text-sm font-bold">{label}</span><span className="block truncate text-xs text-[#7C8E93]">{meta}</span></span>
      <ChevronDown className="size-4 -rotate-90 text-[#7C8E93]" />
    </button>
  );
}

function Drawer({ patient, summary, kind, onClose, onSwitch }: { patient: Patient; summary: PatientSummary; kind: Exclude<DrawerKind, null>; onClose: () => void; onSwitch: (k: DrawerKind) => void }) {
  const title = { followups: "Remind me to ask", careplan: "Care plan & products", wellness: "Wellness tools", lifestyle: "Lifestyle library", data: "All trends, data & score checks" }[kind];
  return (
    <div className="fixed inset-0 z-[90] flex justify-end bg-[#082D3D]/50 backdrop-blur-sm" onMouseDown={onClose}>
      <div role="dialog" aria-label={title} onMouseDown={(e) => e.stopPropagation()}
        className="h-full w-full max-w-[720px] overflow-y-auto bg-[#F5F8F6] p-4 text-[#20343C] shadow-2xl sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <div><p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#17A7A3]">{title}</p><h3 className="font-display text-2xl font-semibold text-[#123F52]">{patient.name}</h3></div>
          <button onClick={onClose} aria-label="Close" className="grid size-10 place-items-center rounded-xl bg-white text-[#123F52] shadow-sm"><X className="size-5" /></button>
        </div>
        <div className="space-y-4">
          {kind === "followups" && <FollowUpsPanel patientId={patient.id} summary={summary} practitionerId={patient.practitionerId} />}
          {kind === "careplan" && <CarePlanPanel patientId={patient.id} onOpenWellness={() => onSwitch("wellness")} onOpenLifestyle={() => onSwitch("lifestyle")} />}
          {kind === "wellness" && <WellnessPanel patient={patient} />}
          {kind === "lifestyle" && <LifestylePanel patient={patient} />}
          {kind === "data" && <><TrendCharts patient={patient} summary={summary} /><EvidenceTable patient={patient} summary={summary} defaultOpen /><PulseKeyCard patient={patient} summary={summary} /></>}
        </div>
      </div>
    </div>
  );
}

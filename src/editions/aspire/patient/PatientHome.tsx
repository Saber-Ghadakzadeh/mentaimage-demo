// Patient home: greeting, key dates, check-in CTAs, supplements, care plan, trends, resources.
import { AudioLines, CalendarDays, CheckCircle2, ChevronRight, ClipboardList } from "lucide-react";
import { DEMO_TODAY, FREQUENCY_DAYS, FREQUENCY_LABEL } from "../config";
import { addDays } from "../seed";
import { selectPatient, selectProgram, useAspire } from "../store";
import { summarizePatient } from "../summary";
import { Card, Eyebrow, Pill, formatDate } from "../ui";
import { SupplementsCard } from "./Supplements";
import { TrendsCard } from "./Trends";
import { CarePlanCard, ResourcesCard } from "./CarePlanAndResources";

export function PatientHome({ patientId, wide, onCheckIn, onPulseKey }: { patientId: string; wide: boolean; onCheckIn: () => void; onPulseKey: () => void }) {
  const { state } = useAspire();
  const patient = selectPatient(state, patientId);
  const program = selectProgram(state, patientId);
  if (!patient) return null;
  const practitioner = state.practitioners.find((p) => p.id === patient.practitionerId);
  const summary = summarizePatient(state, patientId);
  const today = state.checkIns.find((c) => c.patientId === patientId && c.date === DEMO_TODAY);
  const doneToday = today?.status === "completed" && Object.keys(today.values).length > 0;
  const step = FREQUENCY_DAYS[program?.frequency ?? "weekly"];
  const nextCheckIn = summary.nextCheckInDate && !(summary.nextCheckInDate === DEMO_TODAY && doneToday)
    ? summary.nextCheckInDate
    : addDays(doneToday ? DEMO_TODAY : summary.lastCheckInDate ?? DEMO_TODAY, step);
  const dueToday = nextCheckIn <= DEMO_TODAY && !doneToday;
  const firstName = patient.name.split(" ")[0];
  const pulseKeyDoneToday = !!today?.pulseKey && today.source === "demo-session";

  const left = (
    <>
      <Card className="bg-gradient-to-br from-white to-[#E7F7F1]">
        <p className="text-sm font-semibold text-[#5E767E]">{formatDate(DEMO_TODAY, { weekday: "long", month: "long", day: "numeric" })}</p>
        <h1 className="font-display mt-1 text-3xl font-semibold text-[#123F52]">Hello, {firstName}</h1>
        <p className="mt-1 text-base text-[#5E767E]">Your practitioner: <span className="font-bold text-[#123F52]">{practitioner?.name ?? "Your clinic"}</span></p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <DateTile label="Next check-in" value={dueToday ? "Today" : formatDate(nextCheckIn, { weekday: "short", month: "short", day: "numeric" })} sub={program ? FREQUENCY_LABEL[program.frequency] : undefined} />
          <DateTile label="Next visit" value={formatDate(patient.nextVisit, { weekday: "short", month: "short", day: "numeric" })} sub="At Aspire Health" />
        </div>
      </Card>

      <button type="button" onClick={onCheckIn}
        className="group flex w-full items-center gap-4 rounded-2xl bg-[#123F52] p-5 text-left text-white shadow-[0_8px_24px_rgba(18,63,82,0.22)] transition hover:bg-[#1A5367] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#17A7A3]/40">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#17A7A3]">{doneToday ? <CheckCircle2 className="size-6" /> : <ClipboardList className="size-6" />}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-bold uppercase tracking-wider text-[#8FE3D6]">{doneToday ? "Done for today" : dueToday ? "Due today" : "Check in any time"}</span>
          <span className="font-display block text-xl font-semibold">{doneToday ? "Update today's check-in" : "Today's check-in"}</span>
          <span className="block text-sm text-white/75">{program?.name ?? "Monitoring program"} · about 2 minutes</span>
        </span>
        <ChevronRight className="size-6 shrink-0 transition group-hover:translate-x-0.5" />
      </button>

      {program?.pulseKeyWeekly && (
        <button type="button" onClick={onPulseKey}
          className="group flex w-full items-center gap-4 rounded-2xl border border-[#123F52]/10 bg-white p-5 text-left transition hover:border-[#17A7A3]/50 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#17A7A3]/25">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#E7F7F1] text-[#118985]"><AudioLines className="size-6" /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-bold uppercase tracking-wider text-[#17A7A3]">Weekly · optional</span>
            <span className="font-display block text-lg font-semibold text-[#123F52]">Weekly PulseKey reflection</span>
            <span className="block text-sm text-[#5E767E]">Voice + drawing, about 10 minutes</span>
            {pulseKeyDoneToday && <Pill tone="good" className="mt-1.5">Completed today</Pill>}
          </span>
          <ChevronRight className="size-6 shrink-0 text-[#123F52] transition group-hover:translate-x-0.5" />
        </button>
      )}

      <p className="flex items-start gap-2 px-1 text-sm text-[#5E767E]">
        <CalendarDays className="mt-0.5 size-4 shrink-0" />
        Check-ins are shared with your clinic but not monitored in real time. For urgent concerns, call the clinic or 911.
      </p>
      <SupplementsCard patientId={patientId} />
    </>
  );

  const right = (
    <>
      <CarePlanCard patientId={patientId} />
      <TrendsCard patientId={patientId} wide={wide} />
      <ResourcesCard wide={wide} />
    </>
  );

  return (
    <div className={`px-4 py-5 sm:px-5 ${wide ? "grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:items-start" : "space-y-4"}`}>
      <div className="space-y-4">{left}</div>
      <div className="space-y-4">{right}</div>
    </div>
  );
}

function DateTile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-[#123F52]/10 bg-white p-3">
      <Eyebrow className="text-[10px]">{label}</Eyebrow>
      <p className="font-display mt-1 text-lg font-semibold text-[#123F52]">{value}</p>
      {sub && <p className="text-xs text-[#7C8E93]">{sub}</p>}
    </div>
  );
}

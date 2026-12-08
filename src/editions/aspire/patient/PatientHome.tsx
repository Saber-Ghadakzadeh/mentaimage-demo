// Patient home: greeting, key dates, check-in CTAs, supplements, care plan, trends, resources.
import { AudioLines, CalendarDays, CheckCircle2, ChevronRight, ClipboardList } from "lucide-react";
import { DEMO_TODAY, FREQUENCY_DAYS, FREQUENCY_LABEL } from "../config";
import { addDays } from "../seed";
import { selectPatient, selectProgram, useAspire } from "../store";
import { pulseKeyStatus, summarizePatient } from "../summary";
import { formatDate } from "../ui";
import { SupplementsCard } from "./Supplements";
import { TrendsCard } from "./Trends";
import { CarePlanCard } from "./CarePlanAndResources";
import { WellnessToolsCard } from "./WellnessToolsCard";
import { LifestyleLibraryCard } from "../lifestyle/LibraryCard";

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
  const pk = pulseKeyStatus(state, patientId);
  // Weekly minimum: once PulseKey is due, it comes first before the other check-in questions.
  const pulseKeyFirst = pk.overdue && !pulseKeyDoneToday;
  const pkLabel = pulseKeyDoneToday ? "Done today" : pk.daysLeft < 0 ? "Overdue" : pk.daysLeft === 0 ? "Due today" : `Due within ${pk.daysLeft} day${pk.daysLeft === 1 ? "" : "s"}`;
  const pkProgress = Math.max(0, Math.min(1, (pk.daysSince ?? 7) / 7));

  const left = (
    <>
      <section className="pt-2">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#D9F06F]">{formatDate(DEMO_TODAY, { weekday: "long", month: "long", day: "numeric" })}</p>
        <h1 className="font-display mt-2 text-4xl font-semibold tracking-tight">Hello, {firstName}.</h1>
        <p className="mt-2 text-sm text-white/65">Your practitioner: <span className="font-semibold text-white">{practitioner?.name ?? "Your clinic"}</span></p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <DateTile label="Next check-in" value={dueToday ? "Today" : formatDate(nextCheckIn, { weekday: "short", month: "short", day: "numeric" })} sub={program ? FREQUENCY_LABEL[program.frequency] : undefined} />
          <DateTile label="Next visit" value={formatDate(patient.nextVisit, { weekday: "short", month: "short", day: "numeric" })} sub="At Aspire Health" />
        </div>
      </section>

      <article className="rounded-[28px] border border-white/15 bg-[#F4F7EB] p-6 text-[#123F4D] shadow-2xl shadow-[#052D3B]/15">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#147D79]">{doneToday ? "Done for today" : dueToday ? "Due today" : "Check in any time"}</p>
        <h2 className="font-display mt-2 text-2xl font-semibold">{doneToday ? "Thanks for checking in" : "Ready for today's check-in?"}</h2>
        <p className="mt-1 text-sm text-[#62777D]">{program?.name ?? "Monitoring program"} · about 2 minutes</p>
        {pulseKeyFirst && <p className="mt-3 rounded-xl bg-[#FFF3D6] px-3 py-2 text-xs font-semibold text-[#7A5D0E]">Your weekly PulseKey check-in is due, so it comes first today. Your other questions follow.</p>}
        <button type="button" onClick={pulseKeyFirst ? onPulseKey : onCheckIn}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#123F52] px-5 py-3.5 text-sm font-bold text-white transition hover:bg-[#1A5367] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#17A7A3]/40">
          {pulseKeyFirst ? <><AudioLines className="size-4" /> Start with PulseKey</> : doneToday ? <><CheckCircle2 className="size-4" /> Update today's check-in</> : <><ClipboardList className="size-4" /> Start check-in</>}
          <ChevronRight className="size-4" />
        </button>
      </article>

      <button type="button" onClick={onPulseKey}
        className="group w-full rounded-[24px] border border-white/15 bg-white/10 p-5 text-left backdrop-blur-xl transition hover:bg-white/15 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#D9F06F]/30">
        <span className="flex items-center gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#D9F06F] text-[#103F52]"><AudioLines className="size-6" /></span>
          <span className="min-w-0 flex-1">
            <span className={`block text-xs font-bold uppercase tracking-wider ${pulseKeyFirst ? "text-[#FFD19D]" : "text-[#D9F06F]"}`}>PulseKey · {pkLabel}</span>
            <span className="font-display block text-lg font-semibold">Say it or draw it</span>
            <span className="block text-sm text-white/60">Voice and drawing · required at least once a week</span>
          </span>
          <ChevronRight className="size-6 shrink-0 text-white/70 transition group-hover:translate-x-0.5" />
        </span>
        <span className="mt-4 block">
          <span className="block h-1.5 overflow-hidden rounded-full bg-white/12">
            <span className={`block h-full rounded-full ${pulseKeyDoneToday ? "bg-[#D9F06F]" : pulseKeyFirst ? "bg-[#FFB5A5]" : "bg-[#A9E7E2]"}`} style={{ width: `${pulseKeyDoneToday ? 100 : Math.round(pkProgress * 100)}%` }} />
          </span>
          <span className="mt-1.5 flex justify-between text-[11px] text-white/50">
            <span>{pk.lastDate ? `Last done ${formatDate(pk.lastDate)}` : "Not done yet"}</span>
            <span>{pulseKeyDoneToday ? `Next due ${formatDate(addDays(DEMO_TODAY, 7))}` : `Due by ${formatDate(pk.dueBy)}`}</span>
          </span>
        </span>
      </button>

      <p className="rounded-2xl border border-white/12 bg-white/6 px-4 py-3 text-sm leading-relaxed text-white/75">
        <span className="font-semibold text-white">Check-ins not required every day.</span> The more often you check in, especially in your first few weeks, the more your ND can see what's working.
      </p>

      <p className="flex items-start gap-2 px-1 text-xs leading-relaxed text-white/55">
        <CalendarDays className="mt-0.5 size-4 shrink-0" />
        Check-ins are shared with your clinic but not monitored in real time. For urgent concerns, call the clinic or 911.
      </p>
      <LifestyleLibraryCard patientId={patientId} wide={wide} />
      <WellnessToolsCard patientId={patientId} wide={wide} />
      <SupplementsCard patientId={patientId} />
    </>
  );

  const right = (
    <>
      <CarePlanCard patientId={patientId} />
      <TrendsCard patientId={patientId} wide={wide} />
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
    <div className="rounded-2xl border border-white/14 bg-white/10 p-4 backdrop-blur-xl">
      <p className="text-[10px] font-bold uppercase tracking-wider text-white/50">{label}</p>
      <p className="font-display mt-1 text-xl font-semibold">{value}</p>
      {sub && <p className="text-[11px] text-white/45">{sub}</p>}
    </div>
  );
}

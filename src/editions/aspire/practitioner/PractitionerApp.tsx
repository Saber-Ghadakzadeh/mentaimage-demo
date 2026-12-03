// Practitioner workspace for the Aspire Health pilot demo (/aspire/practitioner/*).
// All view state lives in the URL query (?nd=&p=&tab=&period=) so refresh and deep links work.
import { useCallback, useEffect, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { ClinicOperations } from "../operations/ClinicOperations";
import { useAspire, term } from "../store";
import { reviewPriority, summarizePatient, type PeriodKey } from "../summary";
import { formatDate } from "../ui";
import { DEMO_TODAY } from "../config";
import { GreetingHeader, KpiCard, LightPanel, MobileNav, Sidebar } from "./Shell";
import { TodayView } from "./TodayView";
import { ASPIRE_INFO } from "../info";
import { ProgramsTab } from "./ProgramsTab";
import { SettingsTab } from "./SettingsTab";
import { ALL_PRACTITIONERS, isPeriod, isTab, patientsFor, type TabKey } from "./shared";

export function PractitionerApp() {
  const { state } = useAspire();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();

  const ndParam = params.get("nd");
  const nd = ndParam === ALL_PRACTITIONERS || state.practitioners.some((p) => p.id === ndParam) ? ndParam! : state.practitioners[0]?.id ?? ALL_PRACTITIONERS;
  const tab: TabKey = isTab(params.get("tab")) ? (params.get("tab") as TabKey) : "review";
  const period: PeriodKey = isPeriod(params.get("period")) ? (params.get("period") as PeriodKey) : "since_last_visit";

  // Summaries for every visible patient, recomputed from the store whenever anything changes.
  const rows = useMemo(() => {
    return patientsFor(state, nd)
      .map((patient) => {
        const summary = summarizePatient(state, patient.id, period);
        return { patient, summary, priority: reviewPriority(summary) };
      })
      .sort((a, b) => b.priority - a.priority || a.patient.name.localeCompare(b.patient.name));
  }, [state, nd, period]);

  const pParam = params.get("p");
  const selectedId = rows.some((r) => r.patient.id === pParam) ? pParam! : rows[0]?.patient.id ?? null;

  const update = useCallback((patch: Record<string, string | null>, replace = false) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      Object.entries(patch).forEach(([k, v]) => (v === null ? next.delete(k) : next.set(k, v)));
      return next;
    }, { replace });
  }, [setParams]);

  // Normalize the URL (e.g. practitioner changed and the selected patient is not theirs).
  useEffect(() => {
    const patch: Record<string, string | null> = {};
    if (ndParam !== nd) patch.nd = nd;
    if (pParam !== selectedId) patch.p = selectedId;
    if (params.get("tab") !== tab) patch.tab = tab;
    if (params.get("period") !== period) patch.period = period;
    if (Object.keys(patch).length) update(patch, true);
  }, [ndParam, nd, pParam, selectedId, tab, period, params, update]);

  const practitioner = state.practitioners.find((p) => p.id === nd);
  const visibleIds = new Set(rows.map((r) => r.patient.id));
  const completed = rows.reduce((s, r) => s + r.summary.checkInsCompleted, 0);
  const scheduled = rows.reduce((s, r) => s + r.summary.checkInsScheduled, 0);
  const concerns = rows.reduce((s, r) => s + r.summary.openConcerns.length, 0);
  const refillsPending = state.refills.filter((r) => r.status === "pending" && visibleIds.has(r.patientId)).length;
  const patientsTerm = term(state, "patients", "Patients");

  const firstName = practitioner ? practitioner.name.replace(/,.*$/, "").replace(/^Dr\. \S+ /, "Dr. ") : "";
  const onTab = (t: TabKey) => update({ tab: t });
  const onPractitioner = (id: string) => update({ nd: id, p: null });

  return (
    <div className="min-h-screen bg-[#0B3D55] text-white">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_78%_12%,rgba(77,213,194,0.36),transparent_28%),radial-gradient(circle_at_8%_80%,rgba(29,128,142,0.35),transparent_34%),linear-gradient(145deg,#0B3D55_0%,#0E5369_54%,#169A94_100%)]" />
      <div className="relative mx-auto grid min-h-screen max-w-[1600px] lg:grid-cols-[250px_1fr]">
        <Sidebar state={state} nd={nd} tab={tab} onTab={onTab} onPractitioner={onPractitioner} />
        <main className="min-w-0 px-4 py-5 sm:px-7 sm:py-7 xl:px-10">
          <GreetingHeader
            eyebrow={`${formatDate(DEMO_TODAY, { weekday: "long", month: "long", day: "numeric" })} · Aspire Health, Toronto`}
            title={practitioner ? `Good morning, ${firstName}` : "Aspire Health clinic overview"}
            onPatientView={() => navigate("/aspire/patient")} />
          <MobileNav state={state} nd={nd} tab={tab} onTab={onTab} onPractitioner={onPractitioner} />
          {tab === "review" && (
            <>
              <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
                <KpiCard label={`${patientsTerm} monitored`} value={rows.length} sub="Fictional demo" />
                <KpiCard info={ASPIRE_INFO.checkIns} label="Check-ins completed" value={scheduled ? `${Math.round((completed / scheduled) * 100)}%` : "-"} sub={`${completed} of ${scheduled} since last visits`} />
                <KpiCard label="Concerns to review" value={concerns} sub="Patient-reported" alert={concerns > 0} />
                <KpiCard label="Refill requests" value={refillsPending} sub="Awaiting a decision" />
              </div>
              <TodayView rows={rows} selectedId={selectedId} period={period} onSelect={(id) => update({ p: id })} onPeriod={(k) => update({ period: k })} />
            </>
          )}
          {tab === "programs" && <LightPanel><ProgramsTab nd={nd} selectedId={selectedId} onSelect={(id) => update({ p: id })} /></LightPanel>}
          {tab === "inventory" && <LightPanel><ClinicOperations practitionerId={nd} /></LightPanel>}
          {tab === "settings" && <LightPanel><SettingsTab nd={nd} onPractitioner={onPractitioner} /></LightPanel>}
        </main>
      </div>
    </div>
  );
}

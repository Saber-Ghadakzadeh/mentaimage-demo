// Practitioner workspace for the Aspire Health pilot demo (/aspire/practitioner/*).
// All view state lives in the URL query (?nd=&p=&tab=&period=) so refresh and deep links work.
import { useCallback, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router";
import { ClinicOperations } from "../operations/ClinicOperations";
import { useAspire, term } from "../store";
import { reviewPriority, summarizePatient, type PeriodKey } from "../summary";
import { Stat } from "../ui";
import { PatientsTab } from "./PatientsTab";
import { ProgramsTab } from "./ProgramsTab";
import { SettingsTab } from "./SettingsTab";
import { ALL_PRACTITIONERS, isPeriod, isTab, patientsFor, TABS, type TabKey } from "./shared";

export function PractitionerApp() {
  const { state } = useAspire();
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

  return (
    <main className="mx-auto max-w-[1440px] px-3 pb-16 pt-5 sm:px-5">
      {/* Practitioner selector + clinic strip */}
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#17A7A3]">Practitioner workspace</p>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <label className="sr-only" htmlFor="nd-select">Practitioner</label>
            <select id="nd-select" value={nd} onChange={(e) => update({ nd: e.target.value, p: null })}
              className="font-display max-w-full rounded-xl border border-[#123F52]/15 bg-white py-1.5 pl-3 pr-8 text-xl font-semibold text-[#123F52] focus:border-[#17A7A3] focus:outline-none">
              {state.practitioners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              <option value={ALL_PRACTITIONERS}>All practitioners (clinic view)</option>
            </select>
          </div>
          <p className="mt-1 text-xs text-[#5E767E]">
            {practitioner
              ? <>{practitioner.illustrativeRole} · not a confirmed participant · {practitioner.focus}</>
              : <>Clinic view across {state.practitioners.length} illustrative practitioners (not confirmed participants)</>}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:w-[640px]">
          <Stat label={`${patientsTerm} monitored`} value={rows.length} />
          <Stat label="Check-in completion" value={scheduled ? `${Math.round((completed / scheduled) * 100)}%` : "–"} sub={`${completed}/${scheduled} · ${rows[0]?.summary.period.label.toLowerCase() ?? ""}`} />
          <Stat label="Concerns to review" value={concerns} tone={concerns ? "bad" : undefined} />
          <Stat label="Refill requests pending" value={refillsPending} />
        </div>
      </div>

      {/* Tabs */}
      <nav className="mt-5 flex gap-1 overflow-x-auto border-b border-[#123F52]/10" aria-label="Workspace sections">
        {TABS.map((t) => (
          <button key={t.key} onClick={() => update({ tab: t.key })}
            className={`-mb-px shrink-0 border-b-2 px-3.5 py-2.5 text-sm font-bold transition ${tab === t.key ? "border-[#17A7A3] text-[#123F52]" : "border-transparent text-[#5E767E] hover:text-[#123F52]"}`}>
            {t.key === "review" ? patientsTerm : t.label}
          </button>
        ))}
      </nav>

      <div className="mt-5">
        {tab === "review" && (
          <PatientsTab rows={rows} selectedId={selectedId} period={period}
            onSelect={(id) => update({ p: id })} onPeriod={(k) => update({ period: k })} />
        )}
        {tab === "programs" && (
          <ProgramsTab nd={nd} selectedId={selectedId} onSelect={(id) => update({ p: id })} />
        )}
        {tab === "inventory" && <ClinicOperations practitionerId={nd} />}
        {tab === "settings" && <SettingsTab nd={nd} onPractitioner={(id) => update({ nd: id, p: null })} />}
      </div>
    </main>
  );
}

// Patient experience for the Aspire Health pilot demo (mobile-first).
// The selected patient and the inner view both live in the URL (?p=AH-01&view=checkin) so refresh works.
// Every view re-derives from the store by patient id; subtrees are keyed by patient id so local state resets on switch.
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { CheckCircle2, Monitor, Smartphone, X } from "lucide-react";
import { AuthenticPulseKeyFlow, type PulseKeyResult } from "../../../app/components/AuthenticPulseKeyFlow";
import { DEMO_TODAY, DISCLAIMER_LONG } from "../config";
import { selectPatient, useAspire } from "../store";
import { pulseKeyStatus } from "../summary";
import { PatientHome } from "./PatientHome";
import { CheckInFlow } from "./CheckInFlow";

const DEVICE_KEY = "pulsekey-aspire-device";
const DEFAULT_PATIENT = "AH-01";
type View = "home" | "checkin" | "pulsekey";
type Device = "mobile" | "desktop";

function readDevice(): Device {
  try { return window.localStorage.getItem(DEVICE_KEY) === "desktop" ? "desktop" : "mobile"; } catch { return "mobile"; }
}

export function PatientApp() {
  const { state } = useAspire();
  const [params, setParams] = useSearchParams();
  const requested = params.get("p") ?? DEFAULT_PATIENT;
  const patientId = selectPatient(state, requested) ? requested : DEFAULT_PATIENT;
  const rawView = params.get("view");
  const view: View = rawView === "checkin" || rawView === "pulsekey" ? rawView : "home";

  const [device, setDevice] = useState<Device>(readDevice);
  const changeDevice = (d: Device) => {
    setDevice(d);
    try { window.localStorage.setItem(DEVICE_KEY, d); } catch { /* storage disabled */ }
  };

  const setView = (next: View) => {
    setParams((prev) => {
      const sp = new URLSearchParams(prev);
      sp.set("p", patientId);
      if (next === "home") sp.delete("view"); else sp.set("view", next);
      return sp;
    });
  };
  const setPatient = (id: string) => setParams({ p: id });

  useEffect(() => { window.scrollTo({ top: 0 }); }, [view, patientId]);

  return (
    <div className="pb-10">
      <PatientToolbar patientId={patientId} onPatient={setPatient} device={device} onDevice={changeDevice} />
      <div className={`mx-auto transition-[max-width] duration-200 ${device === "mobile" ? "max-w-[430px] sm:mt-4 sm:overflow-hidden sm:rounded-[28px] sm:border sm:border-[#123F52]/10 sm:shadow-[0_20px_60px_rgba(18,63,82,0.14)]" : "max-w-6xl sm:mt-4"}`}>
        <PatientViews key={patientId} patientId={patientId} view={view} setView={setView} wide={device === "desktop"} />
      </div>
      {view !== "pulsekey" && (
        <p className={`mx-auto mt-6 px-5 text-center text-[11px] leading-relaxed text-[#7C8E93] ${device === "mobile" ? "max-w-[430px]" : "max-w-3xl"}`}>
          {DISCLAIMER_LONG}
        </p>
      )}
    </div>
  );
}

function PatientToolbar({ patientId, onPatient, device, onDevice }: { patientId: string; onPatient: (id: string) => void; device: Device; onDevice: (d: Device) => void }) {
  const { state } = useAspire();
  return (
    <div className="border-b border-[#123F52]/10 bg-[#EEF4F2]/90 print:hidden">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-3 py-2 sm:px-5">
        <label className="flex min-w-0 items-center gap-2 text-xs font-semibold text-[#4B6A73]">
          <span className="shrink-0">Viewing as</span>
          <select value={patientId} onChange={(e) => onPatient(e.target.value)}
            className="min-w-0 max-w-[230px] truncate rounded-lg border border-[#123F52]/15 bg-white px-2 py-1.5 text-xs font-bold text-[#123F52] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#17A7A3]/25">
            {state.patients.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.id})</option>)}
          </select>
          <span className="hidden shrink-0 text-[11px] text-[#7C8E93] sm:inline">illustrative patient</span>
        </label>
        <div className="inline-flex rounded-xl border border-[#123F52]/15 bg-white p-0.5" role="group" aria-label="Patient layout">
          {([["mobile", "Mobile", Smartphone], ["desktop", "Desktop", Monitor]] as const).map(([mode, label, Icon]) => (
            <button key={mode} type="button" onClick={() => onDevice(mode)} aria-pressed={device === mode}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${device === mode ? "bg-[#123F52] text-white" : "text-[#56727B] hover:bg-[#EAF5F1]"}`}>
              <Icon className="size-3.5" /> {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function PatientViews({ patientId, view, setView, wide }: { patientId: string; view: View; setView: (v: View) => void; wide: boolean }) {
  const { state, dispatch } = useAspire();
  const [banner, setBanner] = useState<string | null>(null);

  // Weekly PulseKey minimum is enforced: if it is due and not done today, PulseKey comes first.
  const today = state.checkIns.find((c) => c.patientId === patientId && c.date === DEMO_TODAY);
  const pulseKeyDue = pulseKeyStatus(state, patientId).overdue && !(today?.pulseKey && today.source === "demo-session");
  if (view === "checkin" && !pulseKeyDue) {
    return <CheckInFlow patientId={patientId} onExit={() => setView("home")} />;
  }

  if (view === "pulsekey" || view === "checkin") {
    const save = (result: PulseKeyResult) => {
      // submitCheckIn replaces today's record, so carry forward anything already logged today.
      const today = state.checkIns.find((c) => c.patientId === patientId && c.date === DEMO_TODAY);
      dispatch({
        type: "submitCheckIn",
        payload: {
          patientId,
          values: { ...today?.values },
          adherence: { ...today?.adherence },
          tolerability: today?.tolerability,
          concern: today?.concern,
          unexpectedChange: today?.unexpectedChange,
          reflection: today?.reflection,
          customAnswers: today?.customAnswers,
          followUpAnswers: today?.followUpAnswers,
          pulseKey: { voice: result.voiceCompleted, drawing: result.drawingCompleted, stress: result.stress },
        },
      });
      setBanner("Today's PulseKey check-in saved and shared with your clinic.");
      // If PulseKey was required first, continue straight into the daily questions.
      setView(view === "checkin" ? "checkin" : "home");
    };
    return (
      <div className="bg-[#104E68]">
        <AuthenticPulseKeyFlow timeframe="day" variant="clinic" onExit={() => setView("home")} onComplete={save} />
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden bg-[#0E4562] text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_82%_7%,rgba(96,225,207,0.4),transparent_28%),radial-gradient(circle_at_10%_90%,rgba(16,98,124,0.6),transparent_34%),linear-gradient(145deg,#0A3B56_0%,#0F6071_55%,#28AAA4_100%)]" />
      <div className="relative">
      {banner && (
        <div role="status" className="flex items-start gap-3 border-b border-[#1E8A5A]/20 bg-[#E5F5EC] px-5 py-3 text-sm font-semibold text-[#1E6F4A]">
          <CheckCircle2 className="mt-0.5 size-5 shrink-0" />
          <span className="flex-1">{banner}</span>
          <button onClick={() => setBanner(null)} aria-label="Dismiss" className="grid size-7 place-items-center rounded-full hover:bg-white/60"><X className="size-4" /></button>
        </div>
      )}
      <PatientHome patientId={patientId} wide={wide} onCheckIn={() => setView("checkin")} onPulseKey={() => setView("pulsekey")} />
      </div>
    </div>
  );
}

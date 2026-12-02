// Settings: practitioner preferences, terminology and wording overrides, edition feature flags (read-only).
import { CheckCircle2, CircleSlash } from "lucide-react";
import type { FeatureFlag } from "../../../core/editions";
import { ASPIRE_EDITION, FREQUENCY_LABEL, MEASURES, SUMMARY_MEASURES } from "../config";
import { measureLabel, useAspire } from "../store";
import type { Frequency, Practitioner } from "../types";
import { Card } from "../ui";
import { ALL_PRACTITIONERS, DraftWordingNote, inputClass, labelClass, SectionTitle, Segmented } from "./shared";

const FEATURE_INFO: Record<FeatureFlag, { label: string; off?: string }> = {
  pulsekeyMultimodalCheckIn: { label: "Weekly PulseKey reflection (voice + drawing)" },
  monitoringProgram: { label: "Configurable between-visit check-ins" },
  carePlan: { label: "Practitioner-documented care plan" },
  supplementAdherence: { label: "Supplement adherence logging" },
  refillRequests: { label: "Patient refill requests" },
  clinicInventory: { label: "Clinic inventory" },
  externalDispensary: { label: "External dispensary (simulated)" },
  practitionerFollowUps: { label: "Follow-up prompts (\"remind me to ask\")" },
  practitionerMessaging: { label: "Patient-practitioner messaging inbox", off: "Not wanted for this workflow. Patients continue to email or call the front desk." },
  aggregateWorkforceDashboard: { label: "Aggregate workforce dashboard", off: "Workplace edition only." },
  manufacturerAnalyticsPreview: { label: "Manufacturer analytics preview (synthetic data only)" },
  feedbackForm: { label: "Prototype feedback form" },
};

const TERMS: Array<{ key: string; fallback: string; hint: string }> = [
  { key: "patient", fallback: "Patient", hint: "e.g. Client" },
  { key: "patients", fallback: "Patients", hint: "e.g. Clients" },
  { key: "carePlan", fallback: "Care plan", hint: "e.g. Treatment plan" },
  { key: "visit", fallback: "Visit", hint: "e.g. Appointment" },
  { key: "checkIn", fallback: "Check-in", hint: "e.g. Update" },
  { key: "modality", fallback: "Modality", hint: "e.g. Therapy" },
];

export function SettingsTab({ nd, onPractitioner }: { nd: string; onPractitioner: (id: string) => void }) {
  const { state, dispatch } = useAspire();
  const practitioner = state.practitioners.find((p) => p.id === nd);
  const prefs = practitioner?.preferences;
  const setPref = (patch: Partial<Practitioner["preferences"]>) => practitioner && dispatch({ type: "updatePractitionerPrefs", practitionerId: practitioner.id, preferences: patch });

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <SectionTitle>Practitioner preferences</SectionTitle>
        {nd === ALL_PRACTITIONERS || !practitioner || !prefs ? (
          <div>
            <p className="mb-2 text-sm text-[#5E767E]">Preferences are set per practitioner. Choose one:</p>
            <div className="flex flex-wrap gap-2">
              {state.practitioners.map((p) => <button key={p.id} onClick={() => onPractitioner(p.id)} className="rounded-xl border border-[#123F52]/15 px-3 py-1.5 text-sm font-semibold text-[#123F52] hover:border-[#17A7A3]">{p.name}</button>)}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-xs text-[#7C8E93]">{practitioner.name} · {practitioner.illustrativeRole} · not a confirmed participant</p>
            <div>
              <span className={labelClass}>Default check-in frequency for new programs</span>
              <Segmented value={prefs.defaultFrequency} onChange={(v: Frequency) => setPref({ defaultFrequency: v })} options={(Object.keys(FREQUENCY_LABEL) as Frequency[]).map((f) => ({ value: f, label: FREQUENCY_LABEL[f] }))} />
            </div>
            <div>
              <span className={labelClass}>Dispensary</span>
              <Segmented value={prefs.dispensary} onChange={(v) => setPref({ dispensary: v })} options={[{ value: "in_clinic", label: "In clinic" }, { value: "external", label: "External (simulated)" }, { value: "both", label: "Both" }]} />
            </div>
            <div>
              <span className={labelClass}>Review style</span>
              <Segmented value={prefs.reviewStyle} onChange={(v) => setPref({ reviewStyle: v })} options={[{ value: "summary_first", label: "Summary first" }, { value: "detailed", label: "Detailed" }]} />
              <p className="mt-1 text-[11px] text-[#9AAAB0]">Detailed opens the data table behind each summary by default.</p>
            </div>
          </div>
        )}
      </Card>

      <Card>
        <SectionTitle aside={<DraftWordingNote />}>Terminology</SectionTitle>
        <div className="grid gap-3 sm:grid-cols-2">
          {TERMS.map((t) => (
            <div key={t.key}>
              <label className={labelClass} htmlFor={`term-${t.key}`}>{t.fallback}</label>
              <input id={`term-${t.key}`} className={inputClass} placeholder={t.hint} value={state.terminology[t.key] ?? t.fallback}
                onChange={(e) => dispatch({ type: "setTerm", key: t.key, value: e.target.value || t.fallback })} />
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <SectionTitle aside={<DraftWordingNote />}>Measure labels on the dashboard</SectionTitle>
        <div className="grid gap-3 sm:grid-cols-2">
          {SUMMARY_MEASURES.map((id) => (
            <div key={id}>
              <label className={labelClass} htmlFor={`ml-${id}`}>{MEASURES[id].label}</label>
              <input id={`ml-${id}`} className={inputClass} value={measureLabel(state, id)}
                onChange={(e) => dispatch({ type: "setMeasureWording", measureId: id, label: e.target.value || MEASURES[id].label })} />
            </div>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-[#9AAAB0]">Patient-facing question wording is edited in Programs.</p>
      </Card>

      <Card>
        <SectionTitle aside="Read-only for this edition">Edition features</SectionTitle>
        <ul className="divide-y divide-[#123F52]/5">
          {(Object.keys(FEATURE_INFO) as FeatureFlag[]).map((f) => {
            const on = ASPIRE_EDITION.features[f];
            return (
              <li key={f} className="flex items-start gap-2.5 py-2 text-sm">
                {on ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#1E8A5A]" /> : <CircleSlash className="mt-0.5 size-4 shrink-0 text-[#9AAAB0]" />}
                <div>
                  <p className={on ? "text-[#123F52]" : "text-[#7C8E93]"}>{FEATURE_INFO[f].label} <span className="text-[10px] font-bold uppercase">{on ? "On" : "Off"}</span></p>
                  {!on && FEATURE_INFO[f].off && <p className="text-[11px] text-[#9AAAB0]">{FEATURE_INFO[f].off}</p>}
                </div>
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}

// Patients tab: priority list on the left, selected patient review on the right.
// Everything in the review is derived from the store via summarizePatient on each render.
import { useMemo } from "react";
import { MEASURES } from "../config";
import { measureLabel, selectPractitioner, term, useAspire } from "../store";
import { summarizePatient, type PeriodKey } from "../summary";
import { EmptyState } from "../ui";
import { CarePlanPanel } from "./CarePlanPanel";
import { ConcernsPanel } from "./ConcernsPanel";
import { CrossSymptomCallout } from "./CrossSymptomCallout";
import { EvidenceTable } from "./EvidenceTable";
import { FollowUpsPanel } from "./FollowUpsPanel";
import { PatientHeader, PulseKeyCard } from "./PatientHeader";
import { PatientList, type PatientRow } from "./PatientList";
import { SinceLastVisitCard } from "./SinceLastVisitCard";
import { TrendCharts } from "./TrendCharts";

export function PatientsTab({ rows, selectedId, period, onSelect, onPeriod }: {
  rows: PatientRow[]; selectedId: string | null; period: PeriodKey; onSelect: (id: string) => void; onPeriod: (k: PeriodKey) => void;
}) {
  const { state } = useAspire();
  return (
    <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
      <PatientList rows={rows} selectedId={selectedId} onSelect={onSelect} title={term(state, "patients", "Patients")} />
      {selectedId
        ? <PatientReview key={selectedId} patientId={selectedId} period={period} onPeriod={onPeriod} />
        : <EmptyState>No patients for this practitioner.</EmptyState>}
    </div>
  );
}

function PatientReview({ patientId, period, onPeriod }: { patientId: string; period: PeriodKey; onPeriod: (k: PeriodKey) => void }) {
  const { state } = useAspire();
  const summary = useMemo(() => summarizePatient(state, patientId, period), [state, patientId, period]);
  const patient = state.patients.find((p) => p.id === patientId);
  if (!patient) return <EmptyState>Patient not found.</EmptyState>;
  const practitioner = selectPractitioner(state, patient.practitionerId);
  const detailed = practitioner?.preferences.reviewStyle === "detailed";
  const presentingLabel = measureLabel(state, patient.primaryMeasure) ?? MEASURES[patient.primaryMeasure].label;

  return (
    <div className="min-w-0 space-y-4">
      <PatientHeader patient={patient} summary={summary} period={period} onPeriod={onPeriod} />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-4">
          <SinceLastVisitCard summary={summary} presentingLabel={presentingLabel} />
          <CrossSymptomCallout summary={summary} />
          <ConcernsPanel summary={summary} />
          <TrendCharts patient={patient} summary={summary} />
          <EvidenceTable key={`${period}-${detailed}`} patient={patient} summary={summary} defaultOpen={detailed} />
        </div>
        <div className="min-w-0 space-y-4">
          <FollowUpsPanel patientId={patient.id} summary={summary} practitionerId={patient.practitionerId} />
          <CarePlanPanel patientId={patient.id} />
          <PulseKeyCard patient={patient} summary={summary} />
        </div>
      </div>
    </div>
  );
}

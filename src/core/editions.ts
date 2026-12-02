/**
 * PulseKey shared core: edition configuration and feature flags.
 *
 * One PulseKey core (check-ins, voice/drawing/text components, trends, consent)
 * is configured into editions. In this prototype the configuration is static and
 * client-side only; in production it would be served per tenant by the backend.
 */

export type FeatureFlag =
  | "pulsekeyMultimodalCheckIn" // weekly voice + drawing + text check-in (shared core)
  | "monitoringProgram" // configurable between-visit questions
  | "carePlan" // practitioner-documented care plan visible to the patient
  | "supplementAdherence" // patient logs whether agreed products were taken
  | "refillRequests" // patient can request a refill; clinic approves/rejects
  | "clinicInventory" // physical inventory tracking at the clinic
  | "externalDispensary" // recommendation through an external dispensary (simulated)
  | "practitionerFollowUps" // "ask this patient about X in 2 weeks" prompts
  | "practitionerMessaging" // direct patient-practitioner inbox
  | "aggregateWorkforceDashboard" // HR / government aggregate view
  | "manufacturerAnalyticsPreview" // future manufacturer module (synthetic data only)
  | "feedbackForm"; // prototype review feedback

export type Terminology = {
  patient: string;
  patients: string;
  practitioner: string;
  practitioners: string;
  carePlan: string;
  checkIn: string;
  modality: string;
  product: string;
  visit: string;
};

export type EditionConfig = {
  id: string;
  name: string;
  audience: string;
  status: "live" | "prototype" | "future";
  terminology: Terminology;
  features: Record<FeatureFlag, boolean>;
  branding: { productName: string; partnerLabel?: string; accent: string };
};

const allOff: Record<FeatureFlag, boolean> = {
  pulsekeyMultimodalCheckIn: false,
  monitoringProgram: false,
  carePlan: false,
  supplementAdherence: false,
  refillRequests: false,
  clinicInventory: false,
  externalDispensary: false,
  practitionerFollowUps: false,
  practitionerMessaging: false,
  aggregateWorkforceDashboard: false,
  manufacturerAnalyticsPreview: false,
  feedbackForm: false,
};

export const WORKPLACE_EDITION: EditionConfig = {
  id: "workplace",
  name: "PulseKey Workplace / HR",
  audience: "Employers, HR, public-sector teams",
  status: "live",
  terminology: {
    patient: "Employee", patients: "Employees", practitioner: "Wellness lead", practitioners: "Wellness leads",
    carePlan: "Wellbeing plan", checkIn: "Check-in", modality: "Resource", product: "Resource", visit: "Session",
  },
  features: { ...allOff, pulsekeyMultimodalCheckIn: true, aggregateWorkforceDashboard: true },
  branding: { productName: "PulseKey", accent: "#17A7A3" },
};

export const CLINIC_EDITION_BASE: EditionConfig = {
  id: "clinic",
  name: "PulseKey Practitioner / Clinic",
  audience: "Naturopathic and integrative clinics",
  status: "prototype",
  terminology: {
    patient: "Patient", patients: "Patients", practitioner: "Practitioner", practitioners: "Practitioners",
    carePlan: "Care plan", checkIn: "Check-in", modality: "Modality", product: "Product", visit: "Visit",
  },
  features: {
    ...allOff,
    pulsekeyMultimodalCheckIn: true,
    monitoringProgram: true,
    carePlan: true,
    supplementAdherence: true,
    refillRequests: true,
    clinicInventory: true,
    externalDispensary: true,
    practitionerFollowUps: true,
    practitionerMessaging: true,
    feedbackForm: true,
  },
  branding: { productName: "PulseKey", accent: "#17A7A3" },
};

export const MANUFACTURER_MODULE: EditionConfig = {
  id: "manufacturer",
  name: "Manufacturer analytics module",
  audience: "Product manufacturers (aggregate, de-identified only)",
  status: "future",
  terminology: CLINIC_EDITION_BASE.terminology,
  features: { ...allOff, manufacturerAnalyticsPreview: true },
  branding: { productName: "PulseKey Insights", accent: "#17A7A3" },
};

export const EDITIONS = [WORKPLACE_EDITION, CLINIC_EDITION_BASE, MANUFACTURER_MODULE];

export function withOverrides(base: EditionConfig, overrides: Partial<Omit<EditionConfig, "features" | "terminology" | "branding">> & {
  features?: Partial<Record<FeatureFlag, boolean>>;
  terminology?: Partial<Terminology>;
  branding?: Partial<EditionConfig["branding"]>;
}): EditionConfig {
  return {
    ...base,
    ...overrides,
    features: { ...base.features, ...overrides.features },
    terminology: { ...base.terminology, ...overrides.terminology },
    branding: { ...base.branding, ...overrides.branding },
  };
}

// Data model for the Aspire Health pilot demo. All records are fictional.

export type MeasureId =
  | "sleepQuality"
  | "sleepHours"
  | "energy"
  | "digestion"
  | "bowelRegularity"
  | "mood"
  | "stress";

export type Direction = "higher_better" | "lower_better";

export type Measure = {
  id: MeasureId;
  label: string; // dashboard label, e.g. "Digestion"
  question: string; // patient-facing wording (editable)
  type: "scale" | "number";
  min: number;
  max: number;
  unit?: string;
  lowLabel?: string;
  highLabel?: string;
  direction: Direction;
  group: "Sleep" | "Energy" | "Digestion" | "Mood & stress";
  color: string;
};

export type Frequency = "daily" | "every_3_days" | "weekly";

export type QuestionType = "scale" | "yesno" | "number" | "text";

export type ProgramQuestion = {
  id: string;
  measureId?: MeasureId; // linked to a tracked measure (drives trends/summaries)
  text: string;
  type: QuestionType;
  min?: number;
  max?: number;
  unit?: string;
  category: "Sleep" | "Energy" | "Digestion" | "Mood & stress" | "Adherence" | "Tolerability" | "Reflection" | "Custom";
  enabled: boolean;
  custom?: boolean;
};

export type FollowUpPrompt = {
  id: string;
  text: string; // question the patient will be asked
  dueDate: string; // yyyy-mm-dd
  measureId?: MeasureId;
  status: "scheduled" | "answered";
  answer?: string;
  createdBy: string; // practitioner id
};

export type Program = {
  id: string;
  patientId: string;
  templateId: string;
  name: string;
  frequency: Frequency;
  pulseKeyWeekly: boolean; // legacy name: the multimodal (voice/drawing) check-in is daily and always on in this edition
  questions: ProgramQuestion[];
  followUps: FollowUpPrompt[];
  updatedAt: string;
};

export type CarePlanCategory = "lifestyle" | "nutrition" | "supplement" | "modality";

export type CarePlanItem = {
  id: string;
  category: CarePlanCategory;
  title: string;
  detail: string; // practitioner-documented instructions (never generated)
  productId?: string; // only for supplement items
  schedule?: string; // e.g. "1 capsule with breakfast"
  trackAdherence: boolean;
  channel?: "in_clinic" | "external"; // how a product is supplied (supplement items)
  lifestyleToolId?: string; // set when added from the lifestyle library
  startDate: string; // for library tools, the date the ND chose it (drives the patient "New" badge)
};

export type CheckIn = {
  id: string;
  patientId: string;
  date: string; // yyyy-mm-dd, scheduled date
  status: "completed" | "missed" | "upcoming";
  values: Partial<Record<MeasureId, number>>;
  adherence: Record<string, boolean>; // carePlanItemId -> taken as agreed
  tolerability?: "none" | "mild" | "review"; // patient-reported concerns
  concern?: string;
  concernReviewed?: boolean;
  unexpectedChange?: string; // patient-reported unexpected improvement or change
  reflection?: string;
  customAnswers?: Record<string, string | number | boolean>;
  followUpAnswers?: Record<string, string>;
  source: "seed" | "demo-session";
  pulseKey?: { voice: number; drawing: number; stress: number }; // daily multimodal summary (counts only)
};

export type Practitioner = {
  id: string;
  name: string;
  title: string;
  illustrativeRole: string; // e.g. "Lead ND (illustrative role)"
  focus: string;
  preferences: {
    defaultFrequency: Frequency;
    dispensary: "in_clinic" | "external" | "both";
    reviewStyle: "summary_first" | "detailed";
  };
  color: string;
};

export type Patient = {
  id: string;
  name: string;
  initials: string;
  age: number;
  practitionerId: string;
  presentingConcern: string;
  primaryMeasure: MeasureId;
  enrolledDate: string;
  lastVisit: string;
  previousVisit?: string;
  nextVisit: string;
  nextVisitTime?: string; // illustrative appointment time, e.g. "10:00"
  techComfort: "high" | "medium" | "low";
  engagement: "high" | "moderate" | "low";
  storyNote: string; // what the demo is meant to illustrate for this patient
};

export type Product = {
  id: string;
  name: string;
  brand: string; // fictional / illustrative
  category: "Digestive support" | "Fibre" | "Sleep support" | "Energy & B-vitamins" | "Minerals" | "Stress support" | "Omega-3";
  form: string; // "60 capsules"
  wholesaleCAD: number;
  retailCAD: number;
  reorderPoint: number;
  parLevel: number;
};

export type InventoryItem = { productId: string; onHand: number };

export type RefillStatus = "pending" | "approved" | "rejected" | "fulfilled";

export type RefillRequest = {
  id: string;
  patientId: string;
  productId: string;
  carePlanItemId: string;
  requestedOn: string;
  status: RefillStatus;
  channel: "in_clinic" | "external";
  patientNote?: string;
  clinicNote?: string;
  decidedOn?: string;
};

export type ReplenishmentOrder = {
  id: string;
  productId: string;
  qty: number;
  createdOn: string;
  status: "ordered" | "received";
  receivedOn?: string;
};

export type ActivityEvent = {
  id: string;
  date: string;
  kind: "dispensed" | "refill_requested" | "refill_approved" | "refill_rejected" | "replenishment_ordered" | "replenishment_received" | "external_recommendation";
  productId: string;
  qty: number;
  patientId?: string; // operational link inside the clinic only; never exported to manufacturer view
};

export type ValidationScore = {
  id: string;
  patientId: string;
  date: string; // visit date
  instrument: "pss10" | "cbi-personal";
  score: number;
  recordedBy: string; // practitioner id
};

/** One use of a wellness tool (mirrors WellnessCompletion in the production app). */
export type WellnessUse = {
  id: string;
  patientId: string;
  toolId: string;
  date: string;
  minutes: number;
  endedEarly: boolean;
};

/** One logged use of a lifestyle library tool. Feelings are 1 to 5, self-reported before and after. */
export type LifestyleLogEntry = {
  id: string;
  patientId: string;
  toolId: string;
  date: string; // yyyy-mm-dd
  timestamp: string; // ISO
  minutes: number;
  count?: number; // counter tools: total for that day
  before?: number;
  after?: number;
  notes?: string[]; // journal entries (demo state only)
};

export type MeasureWordingOverrides = Partial<Record<MeasureId, { label?: string; question?: string }>>;

export type AspireState = {
  version: number;
  practitioners: Practitioner[];
  patients: Patient[];
  programs: Program[];
  carePlans: Record<string, CarePlanItem[]>; // patientId -> items
  checkIns: CheckIn[];
  products: Product[];
  inventory: InventoryItem[];
  refills: RefillRequest[];
  replenishments: ReplenishmentOrder[];
  activity: ActivityEvent[];
  validations: ValidationScore[]; // in-visit questionnaire scores for PulseKey validation
  wellnessRecs: Record<string, string[]>; // patientId -> wellness tool ids chosen by the ND (the only ones the patient sees)
  wellnessRecDates?: Record<string, Record<string, string>>; // patientId -> toolId -> date the ND chose it
  wellnessUse: WellnessUse[]; // every use is logged, recommended or not
  lifestyleLog: LifestyleLogEntry[]; // lifestyle library uses
  wording: MeasureWordingOverrides;
  terminology: Record<string, string>; // editable label overrides
};

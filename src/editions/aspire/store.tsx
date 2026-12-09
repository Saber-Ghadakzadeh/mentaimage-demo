// Client-side store for the Aspire demo. State lives in localStorage only (per browser).
// Every mutation goes through `dispatch` so records are always updated by id.
import { createContext, useContext, useEffect, useMemo, useReducer } from "react";
import { DEMO_TODAY, MEASURES, STORAGE_KEY } from "./config";
import { createSeedState, SEED_VERSION } from "./seed";
import type {
  ActivityEvent, AspireState, CarePlanItem, LifestyleLogEntry, ValidationScore, CheckIn, FollowUpPrompt, MeasureId, Practitioner, Program, RefillRequest,
} from "./types";

export type CheckInSubmission = {
  patientId: string;
  values: Partial<Record<MeasureId, number>>;
  adherence: Record<string, boolean>;
  tolerability?: CheckIn["tolerability"];
  concern?: string;
  unexpectedChange?: string;
  reflection?: string;
  customAnswers?: CheckIn["customAnswers"];
  followUpAnswers?: Record<string, string>; // followUpId -> answer
  pulseKey?: CheckIn["pulseKey"];
};

export type Action =
  | { type: "reset" }
  | { type: "submitCheckIn"; payload: CheckInSubmission }
  | { type: "logAdherence"; patientId: string; carePlanItemId: string; taken: boolean }
  | { type: "requestRefill"; patientId: string; carePlanItemId: string; note?: string }
  | { type: "decideRefill"; requestId: string; decision: "approved" | "rejected"; note?: string }
  | { type: "fulfilRefill"; requestId: string }
  | { type: "orderReplenishment"; productId: string; qty: number }
  | { type: "receiveReplenishment"; orderId: string }
  | { type: "adjustStock"; productId: string; onHand: number }
  | { type: "addCarePlanItem"; patientId: string; item: Omit<CarePlanItem, "id" | "startDate"> }
  | { type: "updateCarePlanItem"; patientId: string; item: CarePlanItem }
  | { type: "removeCarePlanItem"; patientId: string; itemId: string }
  | { type: "updateProgram"; program: Program }
  | { type: "addFollowUp"; patientId: string; followUp: Omit<FollowUpPrompt, "id" | "status"> }
  | { type: "removeFollowUp"; patientId: string; followUpId: string }
  | { type: "markConcernReviewed"; checkInId: string; reviewed?: boolean }
  | { type: "updatePractitionerPrefs"; practitionerId: string; preferences: Partial<Practitioner["preferences"]> }
  | { type: "setMeasureWording"; measureId: MeasureId; label?: string; question?: string }
  | { type: "setTerm"; key: string; value: string }
  | { type: "recordValidation"; patientId: string; instrument: ValidationScore["instrument"]; score: number; date: string; recordedBy: string }
  | { type: "removeValidation"; id: string }
  | { type: "setWellnessRecs"; patientId: string; toolIds: string[] }
  | { type: "logWellnessUse"; patientId: string; toolId: string; minutes: number; endedEarly?: boolean }
  | { type: "logLifestyle"; entry: Omit<LifestyleLogEntry, "id" | "date" | "timestamp"> };

let counter = 0;
const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(counter++).toString(36)}`;
const event = (e: Omit<ActivityEvent, "id" | "date">): ActivityEvent => ({ ...e, id: uid("AE"), date: DEMO_TODAY });

function reducer(state: AspireState, action: Action): AspireState {
  switch (action.type) {
    case "reset":
      return createSeedState();

    case "submitCheckIn": {
      const p = action.payload;
      // Fill today's scheduled slot if it exists, otherwise add an extra check-in for today.
      const existing = state.checkIns.find((c) => c.patientId === p.patientId && c.date === DEMO_TODAY);
      const record: CheckIn = {
        id: existing?.id ?? uid(`${p.patientId}-${DEMO_TODAY}`), patientId: p.patientId, date: DEMO_TODAY, status: "completed",
        values: p.values, adherence: { ...existing?.adherence, ...p.adherence }, tolerability: p.tolerability ?? (p.concern ? "review" : "none"),
        concern: p.concern?.trim() || undefined,
        // keep "reviewed" if the same concern text is re-saved (e.g. adding the PulseKey check-in later)
        concernReviewed: p.concern?.trim() ? (existing?.concern === p.concern.trim() ? existing?.concernReviewed ?? false : false) : undefined,
        unexpectedChange: p.unexpectedChange?.trim() || undefined, reflection: p.reflection?.trim() || undefined,
        customAnswers: p.customAnswers, followUpAnswers: p.followUpAnswers, pulseKey: p.pulseKey ?? existing?.pulseKey, source: "demo-session",
      };
      const checkIns = existing ? state.checkIns.map((c) => (c.id === existing.id ? record : c)) : [...state.checkIns, record];
      const programs = p.followUpAnswers
        ? state.programs.map((pg) => pg.patientId !== p.patientId ? pg : {
            ...pg,
            followUps: pg.followUps.map((f) => (p.followUpAnswers![f.id] !== undefined ? { ...f, status: "answered" as const, answer: p.followUpAnswers![f.id] } : f)),
          })
        : state.programs;
      return { ...state, checkIns, programs };
    }

    case "logAdherence": {
      const existing = state.checkIns.find((c) => c.patientId === action.patientId && c.date === DEMO_TODAY);
      if (existing) {
        return { ...state, checkIns: state.checkIns.map((c) => c.id === existing.id ? { ...c, adherence: { ...c.adherence, [action.carePlanItemId]: action.taken } } : c) };
      }
      const record: CheckIn = { id: uid(`${action.patientId}-${DEMO_TODAY}`), patientId: action.patientId, date: DEMO_TODAY, status: "upcoming", values: {}, adherence: { [action.carePlanItemId]: action.taken }, source: "demo-session" };
      return { ...state, checkIns: [...state.checkIns, record] };
    }

    case "requestRefill": {
      const item = state.carePlans[action.patientId]?.find((i) => i.id === action.carePlanItemId);
      if (!item?.productId) return state;
      const alreadyPending = state.refills.some((r) => r.patientId === action.patientId && r.carePlanItemId === item.id && r.status === "pending");
      if (alreadyPending) return state;
      const practitioner = state.practitioners.find((pr) => pr.id === state.patients.find((pt) => pt.id === action.patientId)?.practitionerId);
      const channel: RefillRequest["channel"] = item.channel ? item.channel : item.detail.includes("external") || practitioner?.preferences.dispensary === "external" ? "external" : "in_clinic";
      const request: RefillRequest = { id: uid("RF"), patientId: action.patientId, productId: item.productId, carePlanItemId: item.id, requestedOn: DEMO_TODAY, status: "pending", channel, patientNote: action.note?.trim() || undefined };
      return { ...state, refills: [request, ...state.refills], activity: [...state.activity, event({ kind: "refill_requested", productId: item.productId, qty: 1, patientId: action.patientId })] };
    }

    case "decideRefill": {
      const req = state.refills.find((r) => r.id === action.requestId);
      if (!req || req.status !== "pending") return state;
      if (action.decision === "rejected") {
        return {
          ...state,
          refills: state.refills.map((r) => r.id === req.id ? { ...r, status: "rejected", decidedOn: DEMO_TODAY, clinicNote: action.note } : r),
          activity: [...state.activity, event({ kind: "refill_rejected", productId: req.productId, qty: 1, patientId: req.patientId })],
        };
      }
      // Approved. In-clinic: reserve stock now (dispensed). External: simulated recommendation, no stock change.
      if (req.channel === "in_clinic") {
        const stock = state.inventory.find((i) => i.productId === req.productId)?.onHand ?? 0;
        if (stock < 1) return state; // UI should prevent this; nothing changes without stock
        return {
          ...state,
          refills: state.refills.map((r) => r.id === req.id ? { ...r, status: "approved", decidedOn: DEMO_TODAY, clinicNote: action.note ?? "Ready for pickup at front desk." } : r),
          inventory: state.inventory.map((i) => i.productId === req.productId ? { ...i, onHand: i.onHand - 1 } : i),
          activity: [...state.activity, event({ kind: "refill_approved", productId: req.productId, qty: 1, patientId: req.patientId }), event({ kind: "dispensed", productId: req.productId, qty: 1, patientId: req.patientId })],
        };
      }
      return {
        ...state,
        refills: state.refills.map((r) => r.id === req.id ? { ...r, status: "approved", decidedOn: DEMO_TODAY, clinicNote: action.note ?? "Recommendation sent through external dispensary (simulated)." } : r),
        activity: [...state.activity, event({ kind: "refill_approved", productId: req.productId, qty: 1, patientId: req.patientId }), event({ kind: "external_recommendation", productId: req.productId, qty: 1, patientId: req.patientId })],
      };
    }

    case "fulfilRefill":
      return { ...state, refills: state.refills.map((r) => r.id === action.requestId && r.status === "approved" ? { ...r, status: "fulfilled" } : r) };

    case "orderReplenishment": {
      if (action.qty < 1) return state;
      const order = { id: uid("PO"), productId: action.productId, qty: action.qty, createdOn: DEMO_TODAY, status: "ordered" as const };
      return { ...state, replenishments: [order, ...state.replenishments], activity: [...state.activity, event({ kind: "replenishment_ordered", productId: action.productId, qty: action.qty })] };
    }

    case "receiveReplenishment": {
      const order = state.replenishments.find((o) => o.id === action.orderId);
      if (!order || order.status !== "ordered") return state;
      return {
        ...state,
        replenishments: state.replenishments.map((o) => o.id === order.id ? { ...o, status: "received", receivedOn: DEMO_TODAY } : o),
        inventory: state.inventory.map((i) => i.productId === order.productId ? { ...i, onHand: i.onHand + order.qty } : i),
        activity: [...state.activity, event({ kind: "replenishment_received", productId: order.productId, qty: order.qty })],
      };
    }

    case "adjustStock":
      return { ...state, inventory: state.inventory.map((i) => i.productId === action.productId ? { ...i, onHand: Math.max(0, Math.round(action.onHand)) } : i) };

    case "addCarePlanItem": {
      const item: CarePlanItem = { ...action.item, id: uid(`${action.patientId}-cp`), startDate: DEMO_TODAY };
      return { ...state, carePlans: { ...state.carePlans, [action.patientId]: [...(state.carePlans[action.patientId] ?? []), item] } };
    }
    case "updateCarePlanItem":
      return { ...state, carePlans: { ...state.carePlans, [action.patientId]: (state.carePlans[action.patientId] ?? []).map((i) => i.id === action.item.id ? action.item : i) } };
    case "removeCarePlanItem":
      return { ...state, carePlans: { ...state.carePlans, [action.patientId]: (state.carePlans[action.patientId] ?? []).filter((i) => i.id !== action.itemId) } };

    case "updateProgram":
      return { ...state, programs: state.programs.map((pg) => pg.id === action.program.id ? { ...action.program, updatedAt: DEMO_TODAY } : pg) };

    case "addFollowUp":
      return { ...state, programs: state.programs.map((pg) => pg.patientId === action.patientId ? { ...pg, followUps: [...pg.followUps, { ...action.followUp, id: uid("FU"), status: "scheduled" }] } : pg) };
    case "removeFollowUp":
      return { ...state, programs: state.programs.map((pg) => pg.patientId === action.patientId ? { ...pg, followUps: pg.followUps.filter((f) => f.id !== action.followUpId) } : pg) };

    case "markConcernReviewed":
      return { ...state, checkIns: state.checkIns.map((c) => c.id === action.checkInId ? { ...c, concernReviewed: action.reviewed ?? true } : c) };

    case "updatePractitionerPrefs":
      return { ...state, practitioners: state.practitioners.map((p) => p.id === action.practitionerId ? { ...p, preferences: { ...p.preferences, ...action.preferences } } : p) };

    case "setMeasureWording":
      return { ...state, wording: { ...state.wording, [action.measureId]: { ...state.wording[action.measureId], ...(action.label !== undefined ? { label: action.label } : {}), ...(action.question !== undefined ? { question: action.question } : {}) } } };
    case "setTerm":
      return { ...state, terminology: { ...state.terminology, [action.key]: action.value } };

    case "recordValidation":
      if (!Number.isFinite(action.score)) return state;
      return { ...state, validations: [...state.validations, { id: uid("VS"), patientId: action.patientId, instrument: action.instrument, score: action.score, date: action.date, recordedBy: action.recordedBy }] };
    case "removeValidation":
      return { ...state, validations: state.validations.filter((v) => v.id !== action.id) };

    case "setWellnessRecs": {
      const ids = Array.from(new Set(action.toolIds));
      const prev = state.wellnessRecDates?.[action.patientId] ?? {};
      const dates = Object.fromEntries(ids.map((id) => [id, prev[id] ?? DEMO_TODAY]));
      return { ...state, wellnessRecs: { ...state.wellnessRecs, [action.patientId]: ids }, wellnessRecDates: { ...state.wellnessRecDates, [action.patientId]: dates } };
    }
    case "logWellnessUse":
      return { ...state, wellnessUse: [...state.wellnessUse, { id: uid("WU"), patientId: action.patientId, toolId: action.toolId, date: DEMO_TODAY, minutes: action.minutes, endedEarly: !!action.endedEarly }] };
    case "logLifestyle":
      return { ...state, lifestyleLog: [...(state.lifestyleLog ?? []), { ...action.entry, id: uid("LL"), date: DEMO_TODAY, timestamp: new Date().toISOString() }] };
  }
}

function load(): AspireState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AspireState;
      if (parsed.version === SEED_VERSION) return parsed;
    }
  } catch { /* ignore corrupt storage */ }
  return createSeedState();
}

type Ctx = { state: AspireState; dispatch: React.Dispatch<Action> };
const AspireContext = createContext<Ctx | null>(null);

export function AspireProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, load);
  useEffect(() => {
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* storage full or disabled */ }
  }, [state]);
  const value = useMemo(() => ({ state, dispatch }), [state]);
  return <AspireContext.Provider value={value}>{children}</AspireContext.Provider>;
}

export function useAspire() {
  const ctx = useContext(AspireContext);
  if (!ctx) throw new Error("useAspire must be used inside <AspireProvider>");
  return ctx;
}

// ---- selectors (always look up by id; never cache a patient object across renders) ----
export const selectPatient = (s: AspireState, id: string) => s.patients.find((p) => p.id === id);
export const selectPractitioner = (s: AspireState, id: string) => s.practitioners.find((p) => p.id === id);
export const selectProgram = (s: AspireState, patientId: string) => s.programs.find((p) => p.patientId === patientId);
export const selectProduct = (s: AspireState, id: string) => s.products.find((p) => p.id === id);
export const selectStock = (s: AspireState, productId: string) => s.inventory.find((i) => i.productId === productId)?.onHand ?? 0;
export const measureLabel = (s: AspireState, id: MeasureId) => s.wording[id]?.label ?? MEASURES[id].label;
export const measureQuestion = (s: AspireState, id: MeasureId) => s.wording[id]?.question ?? MEASURES[id].question;
export const term = (s: AspireState, key: string, fallback: string) => s.terminology[key] ?? fallback;
export const isLowStock = (s: AspireState, productId: string) => {
  const product = selectProduct(s, productId);
  return product ? selectStock(s, productId) <= product.reorderPoint : false;
};
export const pendingReplenishmentQty = (s: AspireState, productId: string) =>
  s.replenishments.filter((o) => o.productId === productId && o.status === "ordered").reduce((sum, o) => sum + o.qty, 0);

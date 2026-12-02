// Shared helpers for clinic operations. Every count is derived from the store state.
import { DEMO_TODAY } from "../config";
import { isLowStock, pendingReplenishmentQty, selectStock } from "../store";
import type { AspireState, Product } from "../types";

export const dayDiff = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86400000);

export type StockStatus = "ok" | "low" | "out";

export function stockStatus(s: AspireState, productId: string): StockStatus {
  if (selectStock(s, productId) <= 0) return "out";
  return isLowStock(s, productId) ? "low" : "ok";
}

export const STATUS_LABEL: Record<StockStatus, string> = { ok: "OK", low: "Low stock", out: "Out of stock" };
export const STATUS_TONE: Record<StockStatus, "good" | "neutral" | "bad"> = { ok: "good", low: "neutral", out: "bad" };

export function suggestedQty(s: AspireState, p: Product): number {
  return Math.max(0, p.parLevel - selectStock(s, p.id) - pendingReplenishmentQty(s, p.id));
}

export function patientIdsInScope(s: AspireState, practitionerId: string): Set<string> {
  return new Set(s.patients.filter((p) => practitionerId.toUpperCase() === "ALL" || p.practitionerId === practitionerId).map((p) => p.id));
}

export function unitsDispensedLast30(s: AspireState): number {
  return s.activity
    .filter((e) => e.kind === "dispensed" && dayDiff(e.date, DEMO_TODAY) >= 0 && dayDiff(e.date, DEMO_TODAY) < 30)
    .reduce((sum, e) => sum + e.qty, 0);
}

/** Channel the store would use for a refill of this care plan item (mirrors the reducer rule). */
export function itemChannel(s: AspireState, patientId: string, detail: string): "in_clinic" | "external" {
  const prId = s.patients.find((p) => p.id === patientId)?.practitionerId;
  const pref = s.practitioners.find((p) => p.id === prId)?.preferences.dispensary;
  return detail.includes("external") || pref === "external" ? "external" : "in_clinic";
}

export const CHANNEL_LABEL = { in_clinic: "In-clinic stock", external: "External dispensary (simulated)" } as const;

export const inputCls = "rounded-lg border border-[#123F52]/15 bg-white px-2 py-1.5 text-sm text-[#123F52] focus:border-[#17A7A3] focus:outline-none focus:ring-2 focus:ring-[#17A7A3]/20";

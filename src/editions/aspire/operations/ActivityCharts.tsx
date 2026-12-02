// Clinic-level ordering activity (operational data only, no patient information).
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { DEMO_TODAY } from "../config";
import { addDays } from "../seed";
import { selectProduct, useAspire } from "../store";
import { Card, Eyebrow, formatDate } from "../ui";
import { dayDiff } from "./opsShared";

const WEEKS = 8;

export function ActivityCharts() {
  const { state } = useAspire();
  const weekly = Array.from({ length: WEEKS }, (_, i) => {
    const w = WEEKS - 1 - i; // 0 = current week
    return { label: formatDate(addDays(DEMO_TODAY, -(w * 7 + 6))), w, dispensed: 0, recommended: 0 };
  });
  const byCategory = new Map<string, { category: string; dispensed: number; recommended: number }>();
  state.activity.forEach((e) => {
    if (e.kind !== "dispensed" && e.kind !== "external_recommendation") return;
    const ago = dayDiff(e.date, DEMO_TODAY);
    if (ago < 0) return;
    const key = e.kind === "dispensed" ? "dispensed" : "recommended";
    const row = weekly.find((r) => r.w === Math.floor(ago / 7));
    if (row) row[key] += e.qty;
    if (ago < 30) {
      const cat = selectProduct(state, e.productId)?.category ?? "Other";
      const c = byCategory.get(cat) ?? { category: cat, dispensed: 0, recommended: 0 };
      c[key] += e.qty;
      byCategory.set(cat, c);
    }
  });
  const cats = [...byCategory.values()].sort((a, b) => b.dispensed + b.recommended - (a.dispensed + a.recommended));
  const axis = { fontSize: 11, fill: "#5E767E" };
  return (
    <Card>
      <Eyebrow>Step 6</Eyebrow>
      <h3 className="font-display text-lg font-semibold text-[#123F52]">Clinic ordering activity</h3>
      <p className="mt-1 text-xs text-[#5E767E]">Clinic-wide operational counts: units dispensed from in-clinic stock and units recommended through the external dispensary (simulated). No patient-level data.</p>
      <div className="mt-4 grid gap-6 lg:grid-cols-2">
        <div>
          <p className="mb-2 text-xs font-bold text-[#123F52]">Weekly units (last {WEEKS} weeks)</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weekly} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="rgba(18,63,82,0.08)" />
                <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} />
                <YAxis tick={axis} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip cursor={{ fill: "rgba(23,167,163,0.06)" }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar isAnimationActive={false} dataKey="dispensed" name="Dispensed in clinic" stackId="a" fill="#17A7A3" />
                <Bar isAnimationActive={false} dataKey="recommended" name="External (simulated)" stackId="a" fill="#9DB2E6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div>
          <p className="mb-2 text-xs font-bold text-[#123F52]">By category (last 30 days)</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={cats} layout="vertical" margin={{ top: 4, right: 8, left: 8, bottom: 0 }}>
                <CartesianGrid horizontal={false} stroke="rgba(18,63,82,0.08)" />
                <XAxis type="number" tick={axis} tickLine={false} axisLine={false} allowDecimals={false} />
                <YAxis type="category" dataKey="category" tick={axis} tickLine={false} axisLine={false} width={120} />
                <Tooltip cursor={{ fill: "rgba(23,167,163,0.06)" }} />
                <Bar isAnimationActive={false} dataKey="dispensed" name="Dispensed in clinic" stackId="a" fill="#17A7A3" />
                <Bar isAnimationActive={false} dataKey="recommended" name="External (simulated)" stackId="a" fill="#9DB2E6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </Card>
  );
}

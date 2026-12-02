// Section 1: aggregate operational data from the pilot store. No patient ids, names or per-patient rows.
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { DEMO_TODAY } from "../config";
import { addDays } from "../seed";
import { useAspire } from "../store";
import { Card, Eyebrow, formatDate } from "../ui";

const WEEKS = 8;
const dayDiff = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000);
const axis = { fontSize: 11, fill: "#5E767E" };

export function OperationalSection() {
  const { state } = useAspire();
  // Only product, kind, date and qty are read; patientId is never touched here.
  const weekly = Array.from({ length: WEEKS }, (_, i) => ({ w: WEEKS - 1 - i, label: formatDate(addDays(DEMO_TODAY, -((WEEKS - 1 - i) * 7 + 6))), demand: 0, replenished: 0 }));
  const byProduct = new Map(state.products.map((p) => [p.id, { name: p.name, brand: p.brand, category: p.category, demand: 0, ordered: 0 }]));
  state.activity.forEach(({ kind, date, productId, qty }) => {
    const ago = dayDiff(date, DEMO_TODAY);
    if (ago < 0) return;
    const isDemand = kind === "dispensed" || kind === "external_recommendation";
    const row = weekly.find((r) => r.w === Math.floor(ago / 7));
    if (row && isDemand) row.demand += qty;
    if (row && kind === "replenishment_received") row.replenished += qty;
    const p = byProduct.get(productId);
    if (p && ago < WEEKS * 7) { if (isDemand) p.demand += qty; if (kind === "replenishment_ordered") p.ordered += qty; }
  });
  const products = [...byProduct.values()].sort((a, b) => b.demand - a.demand);
  const byCategory = new Map<string, number>();
  products.forEach((p) => byCategory.set(p.category, (byCategory.get(p.category) ?? 0) + p.demand));

  return (
    <Card>
      <Eyebrow>Section 1</Eyebrow>
      <h2 className="font-display text-xl font-semibold text-[#123F52]">Operational data (aggregate)</h2>
      <p className="mt-1 text-sm text-[#5E767E]">Product demand (units dispensed or recommended) and replenishment, aggregated by product, category and week from the demo clinic's operational records. Contains no patient identifiers or per-patient rows.</p>
      <div className="mt-4 grid gap-6 lg:grid-cols-2">
        <div>
          <p className="mb-2 text-xs font-bold text-[#123F52]">Weekly demand vs. stock received (units)</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weekly} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="rgba(18,63,82,0.08)" />
                <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} />
                <YAxis tick={axis} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip cursor={{ fill: "rgba(23,167,163,0.06)" }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar isAnimationActive={false} dataKey="demand" name="Demand" fill="#17A7A3" radius={[4, 4, 0, 0]} />
                <Bar isAnimationActive={false} dataKey="replenished" name="Received" fill="#123F52" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div>
          <p className="mb-2 text-xs font-bold text-[#123F52]">Demand by category (last {WEEKS} weeks)</p>
          <ul className="space-y-1.5">
            {[...byCategory.entries()].sort((a, b) => b[1] - a[1]).map(([cat, n]) => {
              const max = Math.max(1, ...byCategory.values());
              return (
                <li key={cat} className="text-xs">
                  <div className="flex justify-between text-[#3D5961]"><span>{cat}</span><span className="font-bold">{n}</span></div>
                  <div className="mt-0.5 h-2 rounded-full bg-[#EEF2F1]"><div className="h-2 rounded-full bg-[#17A7A3]" style={{ width: `${(n / max) * 100}%` }} /></div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      <div className="mt-5 overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead><tr className="border-b border-[#123F52]/10 text-[11px] uppercase tracking-wider text-[#5E767E]">
            <th className="py-2 pr-3">Product</th><th className="py-2 pr-3">Brand (fictional)</th><th className="py-2 pr-3">Category</th>
            <th className="py-2 pr-3 text-right">Demand, {WEEKS} wk</th><th className="py-2 text-right">Units ordered</th>
          </tr></thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.name} className="border-b border-[#123F52]/6 last:border-0">
                <td className="py-1.5 pr-3 font-semibold text-[#123F52]">{p.name}</td>
                <td className="py-1.5 pr-3 text-[#5E767E]">{p.brand}</td>
                <td className="py-1.5 pr-3 text-[#5E767E]">{p.category}</td>
                <td className="py-1.5 pr-3 text-right">{p.demand}</td>
                <td className="py-1.5 text-right">{p.ordered || "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

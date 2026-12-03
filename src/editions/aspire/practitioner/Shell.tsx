// Dark practitioner shell, matching the original PulseKey practitioner dashboard
// (sidebar, greeting header, glass KPI cards).
import { useNavigate } from "react-router";
import { Activity, ClipboardList, FlaskConical, LockKeyhole, Settings2, ShoppingBag, UserRound } from "lucide-react";
import { ImageWithFallback } from "../../../app/components/figma/ImageWithFallback";
import officialLogo from "../../../imports/2.png";
import { FeedbackButton } from "../feedback/FeedbackDialog";
import type { AspireState } from "../types";
import { ALL_PRACTITIONERS, type TabKey } from "./shared";
import { InfoButton } from "../../../app/components/InfoPopup";

const NAV: Array<{ key: TabKey; label: string; icon: typeof Activity }> = [
  { key: "review", label: "Today", icon: Activity },
  { key: "programs", label: "Check-in Programs", icon: ClipboardList },
  { key: "inventory", label: "Inventory & Orders", icon: ShoppingBag },
  { key: "settings", label: "Settings", icon: Settings2 },
];

export function PractitionerSelect({ state, nd, onChange, id, className = "" }: { state: AspireState; nd: string; onChange: (nd: string) => void; id: string; className?: string }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/45">Viewing as (illustrative)</label>
      <select id={id} value={nd} onChange={(e) => onChange(e.target.value)}
        className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#062E43] px-3 py-2.5 text-sm font-semibold text-white focus:outline-none focus:ring-2 focus:ring-[#D9F06F]/50">
        {state.practitioners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        <option value={ALL_PRACTITIONERS}>All practitioners (clinic)</option>
      </select>
    </div>
  );
}

export function Sidebar({ state, nd, tab, onTab, onPractitioner }: { state: AspireState; nd: string; tab: TabKey; onTab: (t: TabKey) => void; onPractitioner: (nd: string) => void }) {
  const navigate = useNavigate();
  const practitioner = state.practitioners.find((p) => p.id === nd);
  return (
    <aside className="hidden border-r border-white/10 bg-[#062E43]/55 px-5 py-7 backdrop-blur-xl lg:flex lg:flex-col">
      <button onClick={() => navigate("/aspire")} title="Demo home" className="mb-8 block w-full rounded-xl bg-white p-3 text-left transition hover:ring-2 hover:ring-[#17A7A3]">
        <ImageWithFallback src={officialLogo} alt="mentAImage" className="h-8 w-auto object-contain" />
        <p className="mt-2 border-t border-[#123F52]/10 pt-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#426874]">PulseKey™ for Practitioners</p>
        <p className="mt-1 text-xs font-bold text-[#123F52]">Aspire Health</p>
        <p className="text-[10px] text-[#6A8087]">Proposed pilot demo</p>
      </button>
      <nav className="space-y-2" aria-label="Practitioner navigation">
        {NAV.map((item) => (
          <button key={item.key} onClick={() => onTab(item.key)}
            className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${tab === item.key ? "bg-white/12 font-semibold text-white shadow-inner shadow-white/5" : "text-white/65 hover:bg-white/8 hover:text-white"}`}>
            <item.icon className={`size-4 ${tab === item.key ? "text-[#D9F06F]" : ""}`} /> {item.label}
          </button>
        ))}
        <button onClick={() => navigate("/aspire/patient")} className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-white/65 transition hover:bg-white/8 hover:text-white">
          <UserRound className="size-4" /> Patient view
        </button>
      </nav>
      <PractitionerSelect state={state} nd={nd} onChange={onPractitioner} id="nd-select" className="mt-8" />
      {practitioner && <p className="mt-2 text-[11px] leading-relaxed text-white/45">{practitioner.illustrativeRole}. Not a confirmed participant.</p>}
      <div className="mt-auto rounded-2xl border border-white/10 bg-white/8 p-4">
        <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-[#D9F06F]"><LockKeyhole className="size-4" /> Consent protected</div>
        <p className="text-xs leading-relaxed text-white/55">This view only includes what patients have chosen to share. All data is fictional.</p>
      </div>
    </aside>
  );
}

/** Compact nav for phones and tablets (sidebar is desktop only). */
export function MobileNav({ state, nd, tab, onTab, onPractitioner }: { state: AspireState; nd: string; tab: TabKey; onTab: (t: TabKey) => void; onPractitioner: (nd: string) => void }) {
  return (
    <div className="mb-5 space-y-3 lg:hidden">
      <div className="flex gap-1 overflow-x-auto rounded-2xl border border-white/10 bg-[#062E43]/50 p-1">
        {NAV.map((item) => (
          <button key={item.key} onClick={() => onTab(item.key)}
            className={`shrink-0 rounded-xl px-3 py-2 text-xs font-bold ${tab === item.key ? "bg-white text-[#123F52]" : "text-white/70"}`}>{item.label}</button>
        ))}
      </div>
      <PractitionerSelect state={state} nd={nd} onChange={onPractitioner} id="nd-select-mobile" />
    </div>
  );
}

export function GreetingHeader({ eyebrow, title, onPatientView }: { eyebrow: string; title: string; onPatientView: () => void }) {
  return (
    <header className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#D9F06F]">{eyebrow}</p>
        <h1 className="font-display mt-2 text-4xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFD19D]/40 bg-[#FFD19D]/12 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#FFE2BD]">
          <FlaskConical className="size-3.5" /> Prototype · illustrative data
        </span>
        <div className="inline-flex rounded-2xl border border-white/15 bg-white/10 p-1">
          <button onClick={onPatientView} className="rounded-xl px-3 py-1.5 text-xs font-bold text-white/70 hover:text-white">Patient</button>
          <span className="rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-[#123F52]">Practitioner</span>
        </div>
        <FeedbackButton compact context="Practitioner view" />
      </div>
    </header>
  );
}

export function KpiCard({ label, value, sub, alert, info }: { label: string; value: React.ReactNode; sub?: string; alert?: boolean; info?: React.ComponentProps<typeof InfoButton>["info"] }) {
  return (
    <div className="rounded-[22px] border border-white/15 bg-white/10 p-4 backdrop-blur-xl sm:p-5">
      <p className="flex items-center gap-1.5 text-sm text-white/65">{label}{info && <InfoButton info={info} dark />}</p>
      <p className={`font-display mt-3 text-3xl font-semibold sm:text-4xl ${alert ? "text-[#FFB5A5]" : ""}`}>{value}</p>
      {sub && <p className="mt-1 text-[11px] text-white/45">{sub}</p>}
    </div>
  );
}

/** Light panel used for the secondary workspaces (programs, inventory, settings) on the dark shell. */
export function LightPanel({ children }: { children: React.ReactNode }) {
  return <div className="rounded-[28px] bg-[#F5F8F6] p-3 text-[#20343C] shadow-2xl shadow-[#052D3B]/20 sm:p-5">{children}</div>;
}

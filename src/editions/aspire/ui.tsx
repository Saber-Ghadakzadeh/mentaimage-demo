// Small shared UI primitives for the Aspire edition (light theme, consistent with the PulseKey demo).
import { FlaskConical } from "lucide-react";
import { DISCLAIMER_SHORT } from "./config";

export const COLORS = {
  ink: "#123F52",
  inkSoft: "#5E767E",
  teal: "#17A7A3",
  tealDark: "#118985",
  mint: "#E7F7F1",
  bg: "#F5F8F6",
  line: "rgba(18,63,82,0.10)",
  good: "#1E8A5A",
  goodBg: "#E5F5EC",
  neutral: "#8A6A12",
  neutralBg: "#FBF3DC",
  bad: "#B64A3C",
  badBg: "#FBE9E6",
  muted: "#7C8E93",
  mutedBg: "#EEF2F1",
};

export const TONE_CLASS = {
  good: "bg-[#E5F5EC] text-[#1E6F4A]",
  neutral: "bg-[#FBF3DC] text-[#7A5D0E]",
  bad: "bg-[#FBE9E6] text-[#A03E31]",
  muted: "bg-[#EEF2F1] text-[#66787D]",
} as const;

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-[#123F52]/10 bg-white p-5 shadow-[0_1px_2px_rgba(18,63,82,0.04)] ${className}`}>{children}</section>;
}

export function Eyebrow({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <p className={`text-[11px] font-bold uppercase tracking-[0.14em] text-[#17A7A3] ${className}`}>{children}</p>;
}

export function Pill({ tone = "muted", children, className = "" }: { tone?: keyof typeof TONE_CLASS; children: React.ReactNode; className?: string }) {
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${TONE_CLASS[tone]} ${className}`}>{children}</span>;
}

export function Button({
  children, onClick, variant = "primary", disabled, className = "", type = "button", title,
}: {
  children: React.ReactNode; onClick?: () => void; variant?: "primary" | "secondary" | "ghost" | "danger"; disabled?: boolean; className?: string; type?: "button" | "submit"; title?: string;
}) {
  const styles = {
    primary: "bg-[#123F52] text-white hover:bg-[#1A5367]",
    secondary: "border border-[#123F52]/15 bg-white text-[#123F52] hover:border-[#17A7A3]/50",
    ghost: "text-[#123F52] hover:bg-[#123F52]/5",
    danger: "border border-[#B64A3C]/25 bg-white text-[#A03E31] hover:bg-[#FBE9E6]",
  }[variant];
  return (
    <button type={type} title={title} disabled={disabled} onClick={onClick}
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition focus:outline-none focus-visible:ring-4 focus-visible:ring-[#17A7A3]/25 disabled:cursor-not-allowed disabled:opacity-40 ${styles} ${className}`}>
      {children}
    </button>
  );
}

export function PrototypeBadge({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border border-[#E0A100]/40 bg-[#FFF6DB] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#7A5D0E] ${className}`}>
      <FlaskConical className="size-3.5" /> {DISCLAIMER_SHORT}
    </span>
  );
}

export function SimulatedTag({ children = "Simulated" }: { children?: React.ReactNode }) {
  return <span className="rounded-md bg-[#EEF2F1] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#66787D]">{children}</span>;
}

export function Stat({ label, value, sub, tone }: { label: string; value: React.ReactNode; sub?: React.ReactNode; tone?: keyof typeof TONE_CLASS }) {
  return (
    <div className="rounded-2xl border border-[#123F52]/10 bg-white p-4">
      <p className="text-xs font-semibold text-[#5E767E]">{label}</p>
      <p className={`font-display mt-1 text-2xl font-semibold ${tone === "bad" ? "text-[#A03E31]" : tone === "good" ? "text-[#1E6F4A]" : "text-[#123F52]"}`}>{value}</p>
      {sub && <p className="mt-1 text-[11px] text-[#7C8E93]">{sub}</p>}
    </div>
  );
}

export function EmptyState({ children }: { children: React.ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-[#123F52]/15 p-6 text-center text-sm text-[#7C8E93]">{children}</div>;
}

export const formatDate = (iso: string, opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" }) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-CA", { ...opts, timeZone: "UTC" });

export const cad = (n: number) => n.toLocaleString("en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 0 });

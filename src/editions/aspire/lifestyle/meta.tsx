// Icons, colours and small shared pieces for the lifestyle library.
import {
  Activity, Apple, Bath, Bed, BookOpen, Brain, Coffee, Droplet, Droplets, Dumbbell, Flame, Flower2, Footprints, Frown, GlassWater, Heart, HeartPulse,
  Laugh, Leaf, ListChecks, Meh, Moon, Mountain, NotebookPen, PenLine, Play, Plus, Repeat, Salad, Smile, Snowflake, Sparkles, Sprout, Sun, Annoyed,
  Timer, Trees, Utensils, Waves, Wind, type LucideIcon,
} from "lucide-react";
import type { LifestyleCategoryId, LifestyleTemplate, LifestyleTool } from "./bankTypes";
import { LIFESTYLE_CATEGORIES } from "./data";

const ICONS: Record<string, LucideIcon> = {
  Activity, Apple, Bath, Bed, BookOpen, Brain, Coffee, Droplet, Droplets, Dumbbell, Flame, Flower2, Footprints, GlassWater, Heart, HeartPulse, Leaf,
  Moon, Mountain, NotebookPen, PenLine, Salad, Smile, Snowflake, Sparkles, Sprout, Sun, Timer, Trees, Utensils, Waves, Wind,
};
const CAT_FALLBACK: Record<LifestyleCategoryId, LucideIcon> = { sleep: Moon, movement: Footprints, nutrition: Apple, hydrotherapy: Droplets, stress: Wind, nature: Trees, reflection: NotebookPen };
const CAT_COLOR: Record<LifestyleCategoryId, string> = { sleep: "#6C8CD5", movement: "#E0A100", nutrition: "#2FA36B", hydrotherapy: "#3A9AD9", stress: "#17A7A3", nature: "#4C9A4A", reflection: "#A57BD8" };

export const category = (id: LifestyleCategoryId) => LIFESTYLE_CATEGORIES.find((c) => c.id === id);
export const catColor = (id: LifestyleCategoryId) => category(id)?.color ?? CAT_COLOR[id] ?? "#17A7A3";
export const catIcon = (id: LifestyleCategoryId): LucideIcon => ICONS[category(id)?.icon ?? ""] ?? CAT_FALLBACK[id] ?? Sparkles;
export const subLabel = (t: LifestyleTool) => category(t.category)?.subcategories.find((s) => s.id === t.subcategory)?.label ?? "";

export const TEMPLATE_META: Record<LifestyleTemplate, { label: string; icon: LucideIcon }> = {
  interval: { label: "Rounds", icon: Repeat },
  session: { label: "Timed", icon: Play },
  counter: { label: "Tracker", icon: Plus },
  checklist: { label: "Checklist", icon: ListChecks },
  journal: { label: "Journal", icon: PenLine },
};

/** Counters where dailyGoal is a limit to stay under, not a target to reach. */
export const isLimitTool = (t: LifestyleTool) => t.template === "counter" && (t.id === "caffeine-cutoff" || /caffein/i.test(t.counter?.unit ?? ""));

export const EVIDENCE_LABEL = { strong: "Strong evidence", moderate: "Moderate evidence", emerging: "Emerging evidence", traditional: "Traditional use" } as const;

/** Soft tinted background from a hex colour. */
export const tint = (hex: string, alpha = 0.12) => {
  const n = parseInt(hex.replace("#", ""), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
};

const FACES: LucideIcon[] = [Frown, Annoyed, Meh, Smile, Laugh];
const FACE_LABEL = ["Very low", "Low", "Okay", "Good", "Great"];

export function FeelingScale({ value, onChange, color, label }: { value?: number; onChange: (v: number) => void; color: string; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex justify-between gap-1.5">
      {FACES.map((Face, i) => {
        const v = i + 1; const on = value === v;
        return (
          <button key={v} type="button" role="radio" aria-checked={on} aria-label={`${v} of 5, ${FACE_LABEL[i]}`} onClick={() => onChange(v)}
            className={`grid size-12 place-items-center rounded-2xl border-2 transition duration-200 ${on ? "scale-110 text-white shadow-lg" : "border-[#123F52]/10 bg-white text-[#7C8E93] hover:scale-105"}`}
            style={on ? { background: color, borderColor: color } : undefined}>
            <Face className="size-6" />
          </button>
        );
      })}
    </div>
  );
}

export function ToolIcon({ tool, size = "md" }: { tool: LifestyleTool; size?: "md" | "lg" }) {
  const Icon = catIcon(tool.category); const c = catColor(tool.category);
  return (
    <span className={`grid shrink-0 place-items-center rounded-2xl ${size === "lg" ? "size-14" : "size-11"}`} style={{ background: tint(c, 0.16), color: c }}>
      <Icon className={size === "lg" ? "size-7" : "size-5"} />
    </span>
  );
}

export function NewBadge() {
  return <span data-testid="new-badge" className="shrink-0 rounded-full bg-[#D9F06F] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#123F52]">New</span>;
}

export function ToolCard({ tool, onOpen, badge, reason, isNew }: { tool: LifestyleTool; onOpen: () => void; badge?: string; reason?: string; isNew?: boolean }) {
  const T = TEMPLATE_META[tool.template]; const c = catColor(tool.category);
  return (
    <button type="button" onClick={onOpen} data-tool={tool.id}
      className="group relative flex w-full flex-col gap-2 overflow-hidden rounded-2xl border border-[#123F52]/10 bg-white p-3.5 text-left transition hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus-visible:ring-4 focus-visible:ring-[#17A7A3]/25">
      <span className="absolute inset-x-0 top-0 h-1" style={{ background: c }} />
      <span className="flex items-start gap-3">
        <ToolIcon tool={tool} />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 text-sm font-bold text-[#123F52]">{tool.title}{isNew && <NewBadge />}</span>
          <span className="mt-0.5 block text-xs leading-snug text-[#5E767E]">{tool.hook}</span>
        </span>
      </span>
      {reason && <span className="rounded-lg bg-[#F5F8F6] px-2 py-1 text-[11px] font-semibold text-[#5E767E]">{reason}</span>}
      <span className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
        <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5" style={{ background: tint(c, 0.14), color: c }}><T.icon className="size-3" /> {T.label}</span>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF2F1] px-2 py-0.5 text-[#5E767E]"><Timer className="size-3" /> {tool.minutes} min</span>
        {badge && <span className="rounded-full bg-[#E7F7F1] px-2 py-0.5 text-[#118985]">{badge}</span>}
      </span>
    </button>
  );
}

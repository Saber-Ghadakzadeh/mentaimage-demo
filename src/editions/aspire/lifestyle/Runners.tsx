// Full-screen runner for a lifestyle tool: before feeling, the interactive template, after feeling, then it is logged.
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronLeft, ChevronRight, Flame, Info, Minus, Pause, Play, Plus, SkipForward, TriangleAlert, X } from "lucide-react";
import { DEMO_TODAY } from "../config";
import { useAspire } from "../store";
import type { LifestyleTool } from "./bankTypes";
import { catColor, EVIDENCE_LABEL, isLimitTool, FeelingScale, subLabel, tint, ToolIcon, category } from "./meta";
import { formatChange, lastDays, logFor, streak, todayCount } from "./stats";

type Result = { minutes: number; count?: number; notes?: string[] };
type RunnerProps = { tool: LifestyleTool; color: string; patientId: string; onFinish: (r: Result) => void };

const KEYFRAMES = `
@keyframes ll-pop{0%{transform:scale(.3)}70%{transform:scale(1.18)}100%{transform:scale(1)}}
@keyframes ll-in{from{opacity:0;transform:translateX(28px)}to{opacity:1;transform:none}}
@keyframes ll-up{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
@keyframes ll-burst{0%{transform:translate(0,0) scale(1);opacity:1}100%{transform:translate(var(--x),var(--y)) scale(.2);opacity:0}}
@keyframes ll-wave{from{transform:translateX(0)}to{transform:translateX(-50%)}}
@keyframes ll-breathe{0%,100%{transform:scale(.97)}50%{transform:scale(1.03)}}
`;

const fmt = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;

function Ring({ progress, color, size = 232, stroke = 16, children, track = "rgba(18,63,82,0.08)" }: { progress: number; color: string; size?: number; stroke?: number; children?: React.ReactNode; track?: string }) {
  const r = (size - stroke) / 2; const c = 2 * Math.PI * r;
  return (
    <div className="relative mx-auto" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - Math.max(0, Math.min(1, progress)))} style={{ transition: "stroke-dashoffset 250ms linear, stroke 600ms ease" }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

function RoundBtn({ onClick, label, children, primary, color }: { onClick: () => void; label: string; children: React.ReactNode; primary?: boolean; color?: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label}
      className={`grid place-items-center rounded-full transition active:scale-95 ${primary ? "size-16 text-white shadow-lg" : "size-12 border border-[#123F52]/12 bg-white text-[#123F52]"}`}
      style={primary ? { background: color } : undefined}>{children}</button>
  );
}

function useTicker(running: boolean, onTick: (ms: number) => void) {
  const cb = useRef(onTick); cb.current = onTick;
  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    const id = window.setInterval(() => { const now = performance.now(); cb.current(now - last); last = now; }, 100);
    return () => window.clearInterval(id);
  }, [running]);
}

// ---------- interval ----------
const TONE = { warm: "#F0855A", cool: "#3A9AD9" } as const;

function IntervalRunner({ tool, color, onFinish }: RunnerProps) {
  const phases = tool.interval?.phases?.length ? tool.interval.phases : [{ label: "Go", seconds: 30, cue: tool.steps[0] ?? "", tone: "neutral" as const }];
  const rounds = Math.max(1, tool.interval?.rounds ?? 1);
  const [s, setS] = useState({ idx: 0, round: 1, ms: 0, total: 0, done: false });
  const [running, setRunning] = useState(false);
  const phase = phases[s.idx];
  const advance = (prev: typeof s, extra = 0) => {
    const total = prev.total + extra;
    if (prev.idx + 1 < phases.length) return { ...prev, idx: prev.idx + 1, ms: 0, total };
    if (prev.round < rounds) return { ...prev, idx: 0, round: prev.round + 1, ms: 0, total };
    return { ...prev, ms: 0, total, done: true };
  };
  useTicker(running && !s.done, (dt) => setS((prev) => {
    const ms = prev.ms + dt; const dur = phases[prev.idx].seconds * 1000;
    return ms >= dur ? advance({ ...prev, total: prev.total + dt }) : { ...prev, ms, total: prev.total + dt };
  }));
  useEffect(() => { if (s.done) onFinish({ minutes: Math.max(1, Math.round(s.total / 60000)) }); }, [s.done]); // eslint-disable-line react-hooks/exhaustive-deps
  const pc = phase.tone === "neutral" ? color : TONE[phase.tone];
  const left = Math.ceil(phase.seconds - s.ms / 1000);

  return (
    <div className="rounded-3xl p-5 transition-colors duration-700" style={{ background: tint(pc, 0.12) }}>
      <div className="mb-3 flex items-center justify-center gap-1.5" aria-label={`Round ${s.round} of ${rounds}`}>
        {Array.from({ length: rounds }, (_, i) => (
          <span key={i} className="h-2 rounded-full transition-all duration-500" style={{ width: i + 1 === s.round ? 28 : 10, background: i + 1 <= s.round ? pc : "rgba(18,63,82,0.15)" }} />
        ))}
      </div>
      <p className="text-center text-xs font-bold uppercase tracking-wider text-[#5E767E]">Round {s.round} of {rounds}</p>
      <div className="mt-3" style={{ animation: running ? "ll-breathe 4s ease-in-out infinite" : undefined }}>
        <Ring progress={s.ms / (phase.seconds * 1000)} color={pc} track={tint(pc, 0.18)}>
          <div>
            <p className="font-display text-3xl font-semibold transition-colors duration-500" style={{ color: pc }} data-testid="phase-label">{phase.label}</p>
            <p className="font-display mt-1 text-5xl font-semibold tabular-nums text-[#123F52]">{left}</p>
            <p className="text-[11px] font-semibold text-[#7C8E93]">seconds</p>
          </div>
        </Ring>
      </div>
      <p key={`${s.round}-${s.idx}`} className="mt-3 text-center text-base font-semibold text-[#123F52]" style={{ animation: "ll-up 300ms ease-out" }}>{phase.cue}</p>
      <div className="mt-5 flex items-center justify-center gap-4">
        <RoundBtn label="Skip phase" onClick={() => setS((p) => advance(p))}><SkipForward className="size-5" /></RoundBtn>
        <RoundBtn primary color={pc} label={running ? "Pause" : s.total ? "Resume" : "Start"} onClick={() => setRunning(!running)}>{running ? <Pause className="size-7" /> : <Play className="ml-1 size-7" />}</RoundBtn>
        <RoundBtn label="Finish" onClick={() => onFinish({ minutes: Math.max(1, Math.round(s.total / 60000)) })}><Check className="size-5" /></RoundBtn>
      </div>
    </div>
  );
}

// ---------- session ----------
function SessionRunner({ tool, color, onFinish }: RunnerProps) {
  const target = Math.max(1, tool.session?.targetMinutes ?? tool.minutes);
  const [sec, setSec] = useState(0);
  const [running, setRunning] = useState(false);
  const [step, setStep] = useState(0);
  const startX = useRef<number | null>(null);
  useTicker(running, (dt) => setSec((v) => v + dt / 1000));
  const steps = tool.steps.length ? tool.steps : ["Take your time"];
  const go = (d: number) => setStep((v) => Math.max(0, Math.min(steps.length - 1, v + d)));

  return (
    <div className="space-y-4">
      <Ring progress={sec / (target * 60)} color={color} size={208}>
        <div>
          <p className="font-display text-4xl font-semibold tabular-nums text-[#123F52]" data-testid="session-time">{fmt(sec)}</p>
          <p className="text-xs font-semibold text-[#7C8E93]">of {target} min</p>
          <button type="button" onClick={() => setRunning(!running)} aria-label={running ? "Pause timer" : "Start timer"}
            className="mx-auto mt-2 grid size-12 place-items-center rounded-full text-white shadow-md transition active:scale-95" style={{ background: color }}>
            {running ? <Pause className="size-5" /> : <Play className="ml-0.5 size-5" />}
          </button>
        </div>
      </Ring>
      <div className="select-none" onPointerDown={(e) => { startX.current = e.clientX; }}
        onPointerUp={(e) => { if (startX.current !== null) { const dx = e.clientX - startX.current; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1); } startX.current = null; }}>
        <div key={step} className="rounded-2xl border p-4" style={{ animation: "ll-in 280ms ease-out", borderColor: tint(color, 0.35), background: tint(color, 0.08) }}>
          <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color }}>Step {step + 1} of {steps.length}</p>
          <p className="font-display mt-1 text-lg font-semibold text-[#123F52]" data-testid="session-step">{steps[step]}</p>
        </div>
        <div className="mt-2 flex items-center justify-between">
          <button type="button" onClick={() => go(-1)} disabled={step === 0} aria-label="Previous step" className="grid size-9 place-items-center rounded-full bg-[#EEF2F1] text-[#123F52] disabled:opacity-30"><ChevronLeft className="size-4" /></button>
          <div className="flex gap-1.5">{steps.map((_, i) => <span key={i} className="h-1.5 rounded-full transition-all" style={{ width: i === step ? 18 : 6, background: i <= step ? color : "rgba(18,63,82,0.15)" }} />)}</div>
          <button type="button" onClick={() => go(1)} disabled={step === steps.length - 1} aria-label="Next step" className="grid size-9 place-items-center rounded-full bg-[#EEF2F1] text-[#123F52] disabled:opacity-30"><ChevronRight className="size-4" /></button>
        </div>
      </div>
      <button type="button" onClick={() => onFinish({ minutes: Math.max(1, Math.ceil(sec / 60)) })} className="w-full rounded-xl py-3 text-sm font-bold text-white" style={{ background: "#123F52" }}>Finish session</button>
    </div>
  );
}

// ---------- counter ----------
function Burst({ color }: { color: string }) {
  const dots = useMemo(() => Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2; return { x: Math.cos(a) * 120, y: Math.sin(a) * 120, c: i % 2 ? color : "#D9F06F" }; }), [color]);
  return <div className="pointer-events-none absolute inset-0 grid place-items-center">{dots.map((d, i) => (
    <span key={i} className="absolute size-3 rounded-full" style={{ background: d.c, ["--x" as string]: `${d.x}px`, ["--y" as string]: `${d.y}px`, animation: "ll-burst 900ms ease-out forwards" } as React.CSSProperties} />
  ))}</div>;
}

function CounterRunner({ tool, color, patientId, onFinish }: RunnerProps) {
  const { state } = useAspire();
  const log = logFor(state, patientId, tool.id);
  const goal = Math.max(1, tool.counter?.dailyGoal ?? 8);
  const max = Math.max(goal, tool.counter?.max ?? goal * 2);
  const unit = tool.counter?.unit ?? "times";
  const [count, setCount] = useState(() => todayCount(log));
  const [burst, setBurst] = useState(0);
  const limit = isLimitTool(tool);
  const set = (n: number) => { const v = Math.max(0, Math.min(max, n)); if (!limit && v >= goal && count < goal) setBurst((b) => b + 1); setCount(v); };
  const week = lastDays(log, 7, true).map((d, i, arr) => (i === arr.length - 1 ? { ...d, value: count } : d));
  const top = Math.max(goal, ...week.map((d) => d.value));
  const fill = Math.min(1, count / goal);
  const hit = count >= goal;

  return (
    <div className="space-y-5">
      <div className="relative mx-auto size-56">
        <button type="button" onClick={() => set(count + 1)} aria-label={`Add one, ${count} of ${goal} ${unit}`}
          className="relative size-56 overflow-hidden rounded-full border-4 bg-white shadow-xl transition active:scale-95" style={{ borderColor: tint(color, 0.4) }}>
          <span className="absolute inset-x-0 bottom-0 transition-all duration-500 ease-out" style={{ height: `${fill * 100}%`, background: tint(color, 0.55) }}>
            <span className="absolute -top-3 left-0 block h-6 w-[200%]" style={{ animation: "ll-wave 3s linear infinite", background: `radial-gradient(circle at 12px 12px, ${tint(color, 0.55)} 12px, transparent 13px) 0 0/24px 24px repeat-x` }} />
          </span>
          <span className="relative grid h-full place-items-center">
            <span>
              <span key={count} className="font-display block text-6xl font-semibold tabular-nums text-[#123F52]" style={{ animation: "ll-pop 300ms ease-out" }} data-testid="counter-value">{count}</span>
              <span className="block text-sm font-bold text-[#123F52]/70">{limit ? `limit ${goal}` : `of ${goal}`} {unit}</span>
              <span className="mt-1 block text-[11px] font-semibold text-[#123F52]/55">Tap to add</span>
            </span>
          </span>
        </button>
        {burst > 0 && <Burst key={burst} color={color} />}
      </div>
      <div className="flex items-center justify-center gap-4">
        <RoundBtn label="Minus one" onClick={() => set(count - 1)}><Minus className="size-5" /></RoundBtn>
        {limit
          ? <p className={`min-w-32 text-center text-sm font-bold ${count <= goal ? "text-[#1E6F4A]" : "text-[#7A5D0E]"}`} data-testid="limit-note">{count <= goal ? "Within your limit" : "A bit over your limit today, that's okay"}</p>
          : <p className={`min-w-32 text-center text-sm font-bold ${hit ? "text-[#1E6F4A]" : "text-[#5E767E]"}`}>{hit ? "Goal reached, nice work" : `${goal - count} to go`}</p>}
        <RoundBtn label="Plus one" onClick={() => set(count + 1)}><Plus className="size-5" /></RoundBtn>
      </div>
      <div className="rounded-2xl bg-[#F5F8F6] p-3">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#5E767E]">Last 7 days <span className="font-semibold normal-case tracking-normal text-[#9AAAB0]">· dashed line is your {limit ? "limit" : "goal"}</span></p>
        <div className="relative mt-2 flex h-20 items-end gap-2">
          <span className="absolute inset-x-0 border-t border-dashed border-[#123F52]/25" style={{ bottom: `${(goal / top) * 64 + 16}px` }} />
          {week.map((d, i) => (
            <div key={d.date} className="flex flex-1 flex-col items-center gap-1">
              <span className="w-full rounded-t-md transition-all duration-500" style={{ height: `${Math.max(4, (d.value / top) * 64)}px`, background: limit ? (d.value > goal ? "#D2A21C" : tint(color, 0.6)) : d.value >= goal ? color : tint(color, 0.45) }} />
              <span className={`text-[10px] font-bold ${i === 6 ? "text-[#123F52]" : "text-[#9AAAB0]"}`}>{i === 6 ? "Today" : new Date(`${d.date}T12:00:00Z`).toLocaleDateString("en-CA", { weekday: "narrow", timeZone: "UTC" })}</span>
            </div>
          ))}
        </div>
      </div>
      <button type="button" onClick={() => onFinish({ minutes: tool.minutes, count })} className="w-full rounded-xl bg-[#123F52] py-3 text-sm font-bold text-white">Save today</button>
    </div>
  );
}

// ---------- checklist ----------
function ChecklistRunner({ tool, color, patientId, onFinish }: RunnerProps) {
  const { state } = useAspire();
  const items = tool.checklist?.items?.length ? tool.checklist.items : tool.steps;
  const [done, setDone] = useState<Set<number>>(new Set());
  const toggle = (i: number) => setDone((prev) => { const n = new Set(prev); n.has(i) ? n.delete(i) : n.add(i); return n; });
  const log = logFor(state, patientId, tool.id);
  const base = streak(log);
  const doneToday = log.some((e) => e.date === DEMO_TODAY);
  const all = done.size === items.length;
  const shown = all && !doneToday ? base + 1 : base;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between rounded-2xl px-4 py-3" style={{ background: tint(color, 0.1) }}>
        <div className="flex items-center gap-2">
          <span key={shown} className="grid size-10 place-items-center rounded-full bg-white text-[#E07A3F]" style={{ animation: all ? "ll-pop 400ms ease-out" : undefined }}><Flame className="size-5" /></span>
          <div><p className="font-display text-xl font-semibold text-[#123F52]" data-testid="streak">{shown} day{shown === 1 ? "" : "s"}</p><p className="text-[11px] font-semibold text-[#5E767E]">streak</p></div>
        </div>
        <p className="font-display text-2xl font-semibold" style={{ color }}>{done.size}/{items.length}</p>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-[#EEF2F1]"><div className="h-full rounded-full transition-all duration-500 ease-out" style={{ width: `${(done.size / items.length) * 100}%`, background: color }} /></div>
      <ul className="space-y-2">
        {items.map((it, i) => {
          const on = done.has(i);
          return (
            <li key={it}>
              <button type="button" onClick={() => toggle(i)} aria-pressed={on}
                className={`flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left transition ${on ? "bg-white" : "border-[#123F52]/10 bg-white hover:border-[#123F52]/25"}`} style={on ? { borderColor: tint(color, 0.5) } : undefined}>
                <span className="grid size-8 shrink-0 place-items-center rounded-full border-2 transition" style={{ borderColor: on ? color : "rgba(18,63,82,0.2)", background: on ? color : "white" }}>
                  {on && <Check className="size-4 text-white" style={{ animation: "ll-pop 320ms ease-out" }} />}
                </span>
                <span className={`text-sm font-semibold transition ${on ? "text-[#7C8E93] line-through" : "text-[#123F52]"}`}>{it}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {all && <p className="text-center text-sm font-bold text-[#1E6F4A]" style={{ animation: "ll-up 300ms ease-out" }}>All done for tonight</p>}
      <button type="button" disabled={done.size === 0} onClick={() => onFinish({ minutes: tool.minutes, count: done.size })} className="w-full rounded-xl bg-[#123F52] py-3 text-sm font-bold text-white disabled:opacity-40">Finish</button>
    </div>
  );
}

// ---------- journal ----------
function JournalRunner({ tool, color, patientId, onFinish }: RunnerProps) {
  const { state } = useAspire();
  const prompts = tool.journal?.prompts?.length ? tool.journal.prompts : ["What is on your mind?"];
  const mins = Math.max(1, tool.journal?.minutes ?? tool.minutes);
  const [idx, setIdx] = useState(0);
  const [text, setText] = useState("");
  const [notes, setNotes] = useState<string[]>([]);
  const [sec, setSec] = useState(0);
  useTicker(true, (dt) => setSec((v) => v + dt / 1000));
  const past = logFor(state, patientId, tool.id).flatMap((e) => (e.notes ?? []).map((n) => ({ n, date: e.date }))).reverse().slice(0, 4);
  const save = () => { if (!text.trim()) return; setNotes((v) => [...v, `${prompts[idx]} ${text.trim()}`]); setText(""); setIdx((i) => (i + 1) % prompts.length); };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#EEF2F1]"><div className="h-full rounded-full transition-all" style={{ width: `${Math.min(100, (sec / (mins * 60)) * 100)}%`, background: color }} /></div>
        <span className="text-xs font-bold tabular-nums text-[#5E767E]">{fmt(sec)} / {mins} min</span>
      </div>
      <div key={idx} className="rounded-2xl p-4" style={{ background: tint(color, 0.1), animation: "ll-in 280ms ease-out" }}>
        <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color }}>Prompt {idx + 1} of {prompts.length}</p>
        <p className="font-display mt-1 text-xl font-semibold text-[#123F52]" data-testid="journal-prompt">{prompts[idx]}</p>
        <textarea value={text} onChange={(e) => setText(e.target.value.slice(0, 280))} rows={3} placeholder="A few words is enough" aria-label="Your answer"
          className="mt-3 w-full rounded-xl border border-[#123F52]/12 bg-white p-3 text-sm text-[#123F52] focus:border-[#17A7A3] focus:outline-none focus:ring-4 focus:ring-[#17A7A3]/15" />
        <div className="mt-2 flex justify-end gap-2">
          <button type="button" onClick={() => setIdx((i) => (i + 1) % prompts.length)} className="rounded-lg px-3 py-2 text-xs font-bold text-[#5E767E]">Another prompt</button>
          <button type="button" onClick={save} disabled={!text.trim()} className="rounded-lg px-3 py-2 text-xs font-bold text-white disabled:opacity-40" style={{ background: color }}>Save entry</button>
        </div>
      </div>
      {(notes.length > 0 || past.length > 0) && (
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#5E767E]">Saved entries</p>
          <ul className="mt-2 space-y-1.5" data-testid="journal-entries">
            {notes.map((n, i) => <li key={`n${i}`} className="rounded-xl border border-[#123F52]/10 bg-white px-3 py-2 text-sm text-[#123F52]" style={{ animation: "ll-up 300ms ease-out" }}>{n}</li>)}
            {past.map((p, i) => <li key={`p${i}`} className="rounded-xl bg-[#F5F8F6] px-3 py-2 text-sm text-[#5E767E]">{p.n}</li>)}
          </ul>
        </div>
      )}
      <button type="button" onClick={() => onFinish({ minutes: Math.max(1, Math.ceil(sec / 60)), notes })} className="w-full rounded-xl bg-[#123F52] py-3 text-sm font-bold text-white">Finish</button>
    </div>
  );
}

const RUNNERS = { interval: IntervalRunner, session: SessionRunner, counter: CounterRunner, checklist: ChecklistRunner, journal: JournalRunner };

export function RunnerSheet({ tool, patientId, ndName, recommended, onClose }: { tool: LifestyleTool; patientId: string; ndName: string; recommended: boolean; onClose: () => void }) {
  const { dispatch } = useAspire();
  const color = catColor(tool.category);
  const [stage, setStage] = useState<"before" | "run" | "after" | "done">("before");
  const [before, setBefore] = useState<number>();
  const [after, setAfter] = useState<number>();
  const [result, setResult] = useState<Result | null>(null);
  const [info, setInfo] = useState(false);
  const Runner = RUNNERS[tool.template];
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && onClose(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);

  const save = () => {
    if (!result) return;
    dispatch({ type: "logLifestyle", entry: { patientId, toolId: tool.id, minutes: result.minutes, count: result.count, before, after, notes: result.notes?.length ? result.notes : undefined } });
    setStage("done");
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-stretch justify-center bg-[#071F2B]/55 sm:items-center sm:p-4" onClick={onClose}>
      <style>{KEYFRAMES}</style>
      <div role="dialog" aria-modal="true" aria-label={tool.title} onClick={(e) => e.stopPropagation()} data-runner={tool.template}
        className="flex h-full w-full flex-col overflow-hidden bg-[#FAFCFB] shadow-2xl sm:h-auto sm:max-h-[94vh] sm:max-w-lg sm:rounded-3xl">
        <div className="relative shrink-0 px-5 pb-4 pt-5" style={{ background: `linear-gradient(135deg, ${tint(color, 0.22)}, ${tint(color, 0.06)})` }}>
          <div className="flex items-start gap-3">
            <ToolIcon tool={tool} size="lg" />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color }}>{category(tool.category)?.label}{subLabel(tool) ? ` · ${subLabel(tool)}` : ""}</p>
              <h3 className="font-display text-2xl font-semibold leading-tight text-[#123F52]">{tool.title}</h3>
              <p className="text-xs text-[#5E767E]">About {tool.minutes} min{recommended ? ` · from ${ndName}` : ""}</p>
            </div>
            <button type="button" onClick={() => setInfo(!info)} aria-label="Why this helps" aria-expanded={info} className={`grid size-9 shrink-0 place-items-center rounded-full ${info ? "bg-[#123F52] text-white" : "bg-white/80 text-[#123F52]"}`}><Info className="size-4" /></button>
            <button type="button" onClick={onClose} aria-label="Close" className="grid size-9 shrink-0 place-items-center rounded-full bg-white/80 text-[#123F52]"><X className="size-4" /></button>
          </div>
          {tool.cautions.length > 0 && (
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#FFF3D6] px-2.5 py-1 text-[11px] font-bold text-[#7A5D0E]"><TriangleAlert className="size-3.5" /> {tool.cautions[0]}</p>
          )}
          {info && (
            <div className="mt-3 rounded-2xl bg-white/90 p-3 text-sm text-[#2F4F58]" style={{ animation: "ll-up 220ms ease-out" }}>
              <p>{tool.why}</p>
              <p className="mt-2 inline-flex rounded-full bg-[#E7F7F1] px-2 py-0.5 text-[11px] font-bold text-[#118985]">{EVIDENCE_LABEL[tool.evidence.level]}</p>
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {stage === "before" && (
            <div className="space-y-5" style={{ animation: "ll-up 250ms ease-out" }}>
              <div className="rounded-3xl bg-white p-5 text-center shadow-sm">
                <p className="font-display text-xl font-semibold text-[#123F52]">How do you feel right now?</p>
                <p className="mb-4 text-xs text-[#7C8E93]">1 is very low, 5 is great</p>
                <FeelingScale value={before} onChange={setBefore} color={color} label="How do you feel before" />
              </div>
              <button type="button" onClick={() => setStage("run")} className="flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-bold text-white shadow-md" style={{ background: color }}>
                <Play className="size-4" /> {before ? "Let's go" : "Skip and start"}
              </button>
            </div>
          )}
          {stage === "run" && <Runner tool={tool} color={color} patientId={patientId} onFinish={(r) => { setResult(r); setStage("after"); }} />}
          {stage === "after" && (
            <div className="space-y-5" style={{ animation: "ll-up 250ms ease-out" }}>
              <div className="rounded-3xl bg-white p-5 text-center shadow-sm">
                <p className="font-display text-xl font-semibold text-[#123F52]">And how do you feel now?</p>
                <p className="mb-4 text-xs text-[#7C8E93]">Quick tap, then save</p>
                <FeelingScale value={after} onChange={setAfter} color={color} label="How do you feel after" />
              </div>
              <button type="button" onClick={save} className="w-full rounded-xl bg-[#123F52] py-3.5 text-sm font-bold text-white">Save to my log</button>
            </div>
          )}
          {stage === "done" && (
            <div className="py-6 text-center" style={{ animation: "ll-up 300ms ease-out" }}>
              <span className="mx-auto grid size-20 place-items-center rounded-full text-white shadow-lg" style={{ background: color, animation: "ll-pop 450ms ease-out" }}><Check className="size-10" /></span>
              <p className="font-display mt-4 text-2xl font-semibold text-[#123F52]">Logged</p>
              <p className="mt-1 text-sm text-[#5E767E]">
                {result?.count !== undefined && tool.template === "counter" ? `${result.count} ${tool.counter?.unit ?? ""} today` : `${result?.minutes ?? tool.minutes} min`}
                {before && after ? ` · feeling ${formatChange(after - before)}` : ""}
              </p>
              <p className="mt-1 text-xs text-[#7C8E93]">Shared with your clinic with your check-ins.</p>
              <button type="button" onClick={onClose} className="mt-6 rounded-xl bg-[#123F52] px-8 py-3 text-sm font-bold text-white">Done</button>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

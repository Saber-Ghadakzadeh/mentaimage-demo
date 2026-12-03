// Review feedback for the Aspire pilot demo. If FEEDBACK_ENDPOINT is set, submit sends the feedback to a
// Google Apps Script web app that emails it to FEEDBACK_EMAIL and logs it in a Sheet. Otherwise (or if sending
// fails) it opens a prefilled email, with a copy-to-clipboard fallback. A draft is kept in this browser only.
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router";
import { Check, Copy, Loader2, Mail, MessageSquareText, Send, X } from "lucide-react";
import { FEEDBACK_EMAIL, FEEDBACK_ENDPOINT } from "../config";

const DRAFT_KEY = "pulsekey-aspire-feedback-draft-v1";
const SUBJECT = "Aspire pilot demo feedback";
const MAX_BODY = 1800;

export const PRIORITY_OPTIONS = [
  "Between-visit check-ins",
  "Since-last-visit summary",
  "Cross-symptom changes",
  "Voice & drawing reflection",
  "Follow-up prompts",
  "Supplement adherence",
  "Refill requests",
  "Inventory",
  "Program builder",
  "Manufacturer analytics",
] as const;

type Interest = "" | "Yes" | "Maybe" | "Not now";

type Draft = {
  useful: string;
  change: string;
  missing: string;
  priorities: string[];
  interest: Interest;
  name: string;
  role: string;
  other: string;
};

const EMPTY: Draft = { useful: "", change: "", missing: "", priorities: [], interest: "", name: "", role: "", other: "" };

function loadDraft(): Draft {
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (raw) return { ...EMPTY, ...(JSON.parse(raw) as Partial<Draft>) };
  } catch { /* ignore */ }
  return EMPTY;
}

export function buildFeedbackText(d: Draft, page: string, context?: string): string {
  const lines = [
    "Aspire Health pilot demo feedback (PulseKey prototype)",
    `Page: ${page}${context ? ` (${context})` : ""}`,
    "",
    `1. Most useful features: ${d.useful.trim() || "-"}`,
    `2. Change or remove: ${d.change.trim() || "-"}`,
    `3. Missing: ${d.missing.trim() || "-"}`,
    `4. Priorities for first pilot: ${d.priorities.length ? d.priorities.join(", ") : "-"}`,
    `5. Interested in the pilot: ${d.interest || "-"}`,
    `Name / role: ${[d.name.trim(), d.role.trim()].filter(Boolean).join(", ") || "-"}`,
    "",
    `Other comments: ${d.other.trim() || "-"}`,
  ];
  return lines.join("\n");
}

/** Trim text so the URL-encoded mailto body stays within a safe length. */
function fitForMailto(text: string): string {
  if (encodeURIComponent(text).length <= MAX_BODY) return text;
  const note = "\n[Truncated: use 'Copy feedback text' for the full version.]";
  let lo = 0, hi = text.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (encodeURIComponent(text.slice(0, mid) + note).length <= MAX_BODY) lo = mid; else hi = mid - 1;
  }
  return text.slice(0, lo) + note;
}

const field = "w-full rounded-xl border border-[#123F52]/15 bg-white px-3 py-2 text-sm text-[#123F52] placeholder:text-[#9AABAF] focus:border-[#17A7A3] focus:outline-none focus:ring-4 focus:ring-[#17A7A3]/15";

function Question({ n, label, children }: { n?: number; label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-bold text-[#123F52]">{n ? `${n}. ` : ""}{label}</span>
      {children}
    </label>
  );
}

function FeedbackModal({ onClose, context }: { onClose: () => void; context?: string }) {
  const location = useLocation();
  const [draft, setDraft] = useState<Draft>(loadDraft);
  const [copied, setCopied] = useState(false);
  const [sent, setSent] = useState(false);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const [honeypot, setHoneypot] = useState("");

  useEffect(() => {
    try { window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft)); } catch { /* ignore */ }
  }, [draft]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [onClose]);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const togglePriority = (p: string) =>
    setDraft((d) => ({ ...d, priorities: d.priorities.includes(p) ? d.priorities.filter((x) => x !== p) : [...d.priorities, p] }));

  const text = buildFeedbackText(draft, location.pathname, context);

  const openEmail = () => {
    const href = `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(SUBJECT)}&body=${encodeURIComponent(fitForMailto(text))}`;
    window.location.href = href;
    setSent(true);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!FEEDBACK_ENDPOINT) { openEmail(); return; }
    setStatus("sending");
    try {
      // text/plain keeps this a "simple" request (no CORS preflight), which Apps Script web apps accept
      const res = await fetch(FEEDBACK_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ text, name: draft.name, role: draft.role, interest: draft.interest, page: location.pathname, website: honeypot }),
      });
      const result = (await res.json()) as { ok?: boolean };
      if (!result.ok) throw new Error("not ok");
      setStatus("sent");
      setDraft(EMPTY);
    } catch {
      setStatus("failed");
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`To: ${FEEDBACK_EMAIL}\nSubject: ${SUBJECT}\n\n${text}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copy the feedback text below:", text);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-[#0B2733]/45 p-0 sm:items-center sm:p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-labelledby="aspire-feedback-title"
        className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-[#F5F8F6] shadow-2xl sm:rounded-3xl">
        <div className="flex items-start justify-between gap-3 border-b border-[#123F52]/10 bg-white px-5 py-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#17A7A3]">Prototype review</p>
            <h2 id="aspire-feedback-title" className="font-display text-xl font-semibold text-[#123F52]">Share feedback</h2>
            <p className="mt-1 text-xs text-[#5E767E]">All questions are optional. Nothing is sent automatically: submitting opens an email to {FEEDBACK_EMAIL} that you can review first.</p>
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-2 text-[#5E767E] hover:bg-[#123F52]/5"><X className="size-5" /></button>
        </div>

        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
            <Question n={1} label="Which features would be most useful in your practice?">
              <textarea rows={2} className={field} value={draft.useful} onChange={(e) => set("useful", e.target.value)} />
            </Question>
            <Question n={2} label="What would you change or remove?">
              <textarea rows={2} className={field} value={draft.change} onChange={(e) => set("change", e.target.value)} />
            </Question>
            <Question n={3} label="What is missing?">
              <textarea rows={2} className={field} value={draft.missing} onChange={(e) => set("missing", e.target.value)} />
            </Question>
            <fieldset>
              <legend className="mb-1.5 text-sm font-bold text-[#123F52]">4. Which features should we prioritize for the first pilot?</legend>
              <div className="grid gap-1.5 sm:grid-cols-2">
                {PRIORITY_OPTIONS.map((p) => {
                  const on = draft.priorities.includes(p);
                  return (
                    <label key={p} className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm transition ${on ? "border-[#17A7A3] bg-[#E7F7F1] text-[#123F52]" : "border-[#123F52]/12 bg-white text-[#3D5961] hover:border-[#17A7A3]/40"}`}>
                      <input type="checkbox" className="size-4 accent-[#17A7A3]" checked={on} onChange={() => togglePriority(p)} />
                      {p}
                    </label>
                  );
                })}
              </div>
            </fieldset>
            <fieldset>
              <legend className="mb-1.5 text-sm font-bold text-[#123F52]">5. Would you be interested in participating in the pilot?</legend>
              <div className="flex flex-wrap gap-2">
                {(["Yes", "Maybe", "Not now"] as const).map((opt) => (
                  <label key={opt} className={`cursor-pointer rounded-xl border px-4 py-2 text-sm font-semibold transition ${draft.interest === opt ? "border-[#17A7A3] bg-[#E7F7F1] text-[#123F52]" : "border-[#123F52]/12 bg-white text-[#3D5961]"}`}>
                    <input type="radio" name="interest" className="sr-only" checked={draft.interest === opt} onChange={() => set("interest", opt)} />
                    {opt}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="grid gap-3 sm:grid-cols-2">
              <Question label="Name (optional)">
                <input className={field} value={draft.name} onChange={(e) => set("name", e.target.value)} autoComplete="name" />
              </Question>
              <Question label="Role (optional)">
                <input className={field} value={draft.role} onChange={(e) => set("role", e.target.value)} placeholder="e.g. ND, clinic manager" />
              </Question>
            </div>
            <Question label="Anything else?">
              <textarea rows={3} className={field} value={draft.other} onChange={(e) => set("other", e.target.value)} />
            </Question>
            <p className="text-[11px] text-[#7C8E93]">Page context included: <span className="font-mono">{location.pathname}</span>. Your draft is saved in this browser only.</p>
            <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} className="hidden" name="website" />
            {status === "sent" && <p role="status" className="rounded-xl bg-[#E7F7F1] px-3 py-2 text-sm font-semibold text-[#1E6F4A]">Thank you. Your feedback was sent to the mentAImage team.</p>}
            {status === "failed" && <p role="alert" className="rounded-xl bg-[#FBE9E6] px-3 py-2 text-xs font-semibold text-[#A03E31]">Sorry, it could not be sent automatically. Please use "Send by email instead" or "Copy feedback text".</p>}
            {sent && <p className="rounded-xl bg-[#E7F7F1] px-3 py-2 text-xs font-semibold text-[#1E6F4A]">Your email app should have opened. If it did not, use "Copy feedback text" and paste it into an email to {FEEDBACK_EMAIL}.</p>}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#123F52]/10 bg-white px-5 py-3">
            <button type="button" onClick={() => { if (window.confirm("Clear this feedback draft?")) setDraft(EMPTY); }} className="text-xs font-bold text-[#7C8E93] hover:text-[#A03E31]">Clear draft</button>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={copy} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#123F52]/15 bg-white px-4 text-sm font-bold text-[#123F52] hover:border-[#17A7A3]/50">
                {copied ? <Check className="size-4 text-[#17A7A3]" /> : <Copy className="size-4" />} {copied ? "Copied" : "Copy feedback text"}
              </button>
              {FEEDBACK_ENDPOINT && (
                <button type="button" onClick={openEmail} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#123F52]/15 bg-white px-4 text-sm font-bold text-[#123F52] hover:border-[#17A7A3]/50">
                  <Mail className="size-4" /> Send by email instead
                </button>
              )}
              <button type="submit" disabled={status === "sending"} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#17A7A3] px-4 text-sm font-bold text-white hover:bg-[#118985] disabled:opacity-60">
                {FEEDBACK_ENDPOINT
                  ? <>{status === "sending" ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} {status === "sending" ? "Sending..." : "Send feedback"}</>
                  : <><Mail className="size-4" /> Open email to send</>}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export function FeedbackButton({ context, compact }: { context?: string; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}
        className={`inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#17A7A3] font-bold text-white shadow-sm transition hover:bg-[#118985] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#17A7A3]/30 ${compact ? "px-3 py-2 text-xs" : "min-h-11 px-5 text-sm"}`}>
        <MessageSquareText className={compact ? "size-3.5" : "size-4"} /> Share feedback
      </button>
      {/* Portal to <body>: a blurred/sticky ancestor (the top bar) would otherwise clip a fixed overlay. */}
      {open && createPortal(<FeedbackModal context={context} onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}

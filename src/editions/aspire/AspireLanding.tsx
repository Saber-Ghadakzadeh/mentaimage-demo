// Landing / role selector for the Aspire Health pilot demo at /aspire.
import { useNavigate } from "react-router";
import { ArrowRight, BarChart3, Layers, Smartphone, Stethoscope } from "lucide-react";
import { ImageWithFallback } from "../../app/components/figma/ImageWithFallback";
import officialLogo from "../../imports/2.png";
import { EDITIONS } from "../../core/editions";
import { DISCLAIMER_LONG } from "./config";
import { FeedbackButton } from "./feedback/FeedbackDialog";
import { Card, Eyebrow, Pill, PrototypeBadge } from "./ui";

const ROLES = [
  { title: "Patient", to: "/aspire/patient?p=AH-01", icon: Smartphone, desc: "Mobile check-ins, voice & drawing reflection, care plan, refill requests" },
  { title: "Practitioner", to: "/aspire/practitioner?nd=ND-A&p=AH-01", icon: Stethoscope, desc: "Since-last-visit summaries, cross-symptom changes, program builder, inventory" },
];

const TOUR = [
  "Practitioner view, Hannah Whitfield: constipation unchanged but energy improved markedly.",
  "Open the data behind the summary.",
  "Add a follow-up prompt.",
  "Switch to Patient: complete today's check-in, answer the follow-up, request a refill.",
  "Back to Practitioner, open Inventory & orders and approve the refill; watch stock update.",
  "Share feedback.",
];

const CORE = ["Sign-in and roles (concept)", "Between-visit check-ins", "Voice, drawing and text reflection", "Trends and summaries", "Consent and privacy controls"];
const STATUS_TONE = { live: "good", prototype: "neutral", future: "muted" } as const;

export function AspireLanding() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-[#F5F8F6]">
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        <header className="text-center">
          <ImageWithFallback src={officialLogo} alt="mentAImage" className="mx-auto h-12 w-auto object-contain sm:h-14" />
          <div className="mt-4 flex justify-center"><PrototypeBadge /></div>
          <h1 className="font-display mt-4 text-3xl font-semibold text-[#123F52] sm:text-5xl">PulseKey™ Practitioner Edition</h1>
          <p className="mt-2 text-lg text-[#3D5961] sm:text-xl">Proposed pilot demo prepared for Aspire Health</p>
          <p className="mt-2 text-xs text-[#7C8E93]">Prepared for discussion with Dr. Odessa Gill, ND, and colleagues. Not an endorsement or adoption by Aspire Health.</p>
          <p className="mx-auto mt-4 max-w-2xl rounded-xl border border-[#E0A100]/30 bg-[#FFF8E3] px-4 py-3 text-xs leading-relaxed text-[#7A5D0E]">{DISCLAIMER_LONG}</p>
        </header>

        <section className="mt-8 grid gap-4 sm:grid-cols-2" aria-label="Choose a role">
          {ROLES.map((r) => (
            <button key={r.title} onClick={() => navigate(r.to)}
              className="group rounded-2xl border border-[#123F52]/10 bg-white p-6 text-left shadow-[0_1px_2px_rgba(18,63,82,0.04)] transition hover:-translate-y-0.5 hover:border-[#17A7A3]/50 hover:shadow-md focus:outline-none focus-visible:ring-4 focus-visible:ring-[#17A7A3]/25">
              <span className="flex size-11 items-center justify-center rounded-xl bg-[#E7F7F1] text-[#17A7A3]"><r.icon className="size-5" /></span>
              <span className="font-display mt-4 flex items-center gap-2 text-xl font-semibold text-[#123F52]">
                {r.title} view <ArrowRight className="size-4 transition group-hover:translate-x-1" />
              </span>
              <span className="mt-1 block text-sm text-[#5E767E]">{r.desc}</span>
            </button>
          ))}
        </section>

        <div className="mt-4 grid gap-4 md:grid-cols-5">
          <Card className="md:col-span-3">
            <Eyebrow>Suggested 5-minute tour</Eyebrow>
            <ol className="mt-3 space-y-2.5">
              {TOUR.map((step, i) => (
                <li key={i} className="flex gap-3 text-sm text-[#3D5961]">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#123F52] text-[11px] font-bold text-white">{i + 1}</span>
                  <span className="pt-0.5">{step}</span>
                </li>
              ))}
            </ol>
          </Card>
          <Card className="md:col-span-2">
            <Eyebrow>Pilot concept (tentative)</Eyebrow>
            <ul className="mt-3 space-y-2 text-sm text-[#3D5961]">
              <li><b className="text-[#123F52]">2–3</b> practitioners</li>
              <li><b className="text-[#123F52]">~15</b> patients</li>
              <li><b className="text-[#123F52]">8–12</b> weeks</li>
            </ul>
            <p className="mt-3 rounded-lg bg-[#EEF2F1] px-3 py-2 text-xs font-semibold text-[#5E767E]">Nothing is confirmed. Scope, participants and timing are for discussion.</p>
            <div className="mt-4"><FeedbackButton context="Landing" /></div>
          </Card>
        </div>

        <Card className="mt-4">
          <div className="flex items-center gap-2"><Layers className="size-4 text-[#17A7A3]" /><Eyebrow>How this fits the PulseKey platform</Eyebrow></div>
          <div className="mt-3 grid gap-5 md:grid-cols-2">
            <div>
              <p className="text-sm font-bold text-[#123F52]">Shared core</p>
              <ul className="mt-2 flex flex-wrap gap-1.5">{CORE.map((c) => <li key={c}><Pill tone="muted">{c}</Pill></li>)}</ul>
            </div>
            <div>
              <p className="text-sm font-bold text-[#123F52]">Editions configured on the core</p>
              <ul className="mt-2 space-y-2">
                {EDITIONS.map((e) => (
                  <li key={e.id} className="flex items-start justify-between gap-3 text-sm">
                    <span><span className="font-semibold text-[#123F52]">{e.name}</span><span className="block text-xs text-[#7C8E93]">{e.audience}</span></span>
                    <Pill tone={STATUS_TONE[e.status]}>{e.status}</Pill>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Card>

        <footer className="mt-8 flex flex-col items-center gap-3 text-center text-xs text-[#7C8E93]">
          <button onClick={() => navigate("/aspire/manufacturer")} className="inline-flex items-center gap-1.5 font-semibold text-[#5E767E] underline-offset-2 hover:text-[#123F52] hover:underline">
            <BarChart3 className="size-3.5" /> Optional: manufacturer analytics preview (simulated, future)
          </button>
          <a href={import.meta.env.BASE_URL} className="font-semibold text-[#5E767E] underline-offset-2 hover:text-[#123F52] hover:underline">Back to the original PulseKey demo</a>
          <p>mentAImage · PulseKey™ prototype · All data fictional and stored only in this browser.</p>
        </footer>
      </main>
    </div>
  );
}

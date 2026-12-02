// Landing / role selector for the Aspire Health pilot demo at /aspire.
// Mirrors the original PulseKey demo landing: short hero + two role cards.
import { useNavigate } from "react-router";
import { ArrowRight, LockKeyhole, ShieldCheck, Sparkles, Stethoscope, UserRound } from "lucide-react";
import { ImageWithFallback } from "../../app/components/figma/ImageWithFallback";
import officialLogo from "../../imports/2.png";

export function AspireLanding() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-[#F8FAF9] text-[#20343C]">
      <header className="mx-auto flex max-w-[1320px] items-center justify-between px-5 py-5 sm:px-8 lg:px-10">
        <ImageWithFallback src={officialLogo} alt="mentAImage official logo" className="h-10 w-auto object-contain sm:h-12" />
      </header>
      <main className="mx-auto grid max-w-[1320px] items-center gap-12 px-5 pb-14 pt-10 sm:px-8 lg:min-h-[calc(100vh-90px)] lg:grid-cols-[0.88fr_1.12fr] lg:px-10 lg:py-16">
        <section>
          <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-[#E7F7F1] px-3 py-2 text-xs font-bold text-[#147D79]">
            <Sparkles className="size-3.5" /> PULSEKEY™ BY MENTAIMAGE™
          </div>
          <h1 className="font-display max-w-xl text-5xl font-semibold leading-[0.98] tracking-[-0.04em] text-[#123F52] sm:text-6xl lg:text-7xl">
            Know what changed <span className="text-[#17A7A3]">since the last visit.</span>
          </h1>
          <p className="mt-7 max-w-xl text-lg leading-relaxed text-[#587078]">
            A proposed pilot demo for Aspire Health: brief between-visit check-ins for patients, and a quick review of sleep, energy, digestion, mood and adherence for practitioners.
          </p>
          <div className="mt-8 flex flex-wrap gap-5 text-xs font-semibold text-[#6A8087]">
            <span className="flex items-center gap-2"><ShieldCheck className="size-4 text-[#17A7A3]" /> Fictional demonstration data</span>
            <span className="flex items-center gap-2"><LockKeyhole className="size-4 text-[#17A7A3]" /> Private by default</span>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          <button onClick={() => navigate("/aspire/patient?p=AH-01")}
            className="group min-h-[330px] overflow-hidden rounded-[30px] border border-[#17A7A3]/15 bg-white p-7 text-left shadow-[0_22px_70px_rgba(18,63,82,0.1)] transition hover:-translate-y-1 hover:shadow-[0_28px_80px_rgba(18,63,82,0.16)] focus:outline-none focus:ring-4 focus:ring-[#17A7A3]/20">
            <div className="grid size-14 place-items-center rounded-2xl bg-[#E7F7F1] text-[#118985]"><UserRound className="size-6" /></div>
            <p className="mt-14 text-xs font-bold uppercase tracking-[0.16em] text-[#17A7A3]">Patient</p>
            <h2 className="font-display mt-2 text-3xl font-semibold text-[#123F52]">My check-ins</h2>
            <p className="mt-3 text-sm leading-relaxed text-[#667D84]">A short check-in between visits, voice and drawing reflection, and my care plan.</p>
            <span className="mt-7 flex items-center gap-2 text-sm font-bold text-[#123F52]">Open patient view <ArrowRight className="size-4 transition group-hover:translate-x-1" /></span>
          </button>
          <button onClick={() => navigate("/aspire/practitioner?nd=ND-A&p=AH-01")}
            className="group min-h-[330px] overflow-hidden rounded-[30px] bg-[#123F52] p-7 text-left text-white shadow-[0_22px_70px_rgba(18,63,82,0.18)] transition hover:-translate-y-1 hover:bg-[#174C60] focus:outline-none focus:ring-4 focus:ring-[#17A7A3]/20">
            <div className="grid size-14 place-items-center rounded-2xl bg-[#49C7B5] text-[#123F52]"><Stethoscope className="size-6" /></div>
            <p className="mt-14 text-xs font-bold uppercase tracking-[0.16em] text-[#8EE0D2]">Practitioner</p>
            <h2 className="font-display mt-2 text-3xl font-semibold">Clinical workspace</h2>
            <p className="mt-3 text-sm leading-relaxed text-white/62">See what changed for each patient since their last visit, in one glance.</p>
            <span className="mt-7 flex items-center gap-2 text-sm font-bold">Open practitioner view <ArrowRight className="size-4 transition group-hover:translate-x-1" /></span>
          </button>
          <div className="col-span-full rounded-2xl border border-[#123F52]/10 bg-[#EAF4FC] px-5 py-4 text-center text-sm text-[#536D78]">
            Prototype · Illustrative data only · Not a clinical tool · Not an endorsement by Aspire Health
          </div>
        </section>
      </main>
    </div>
  );
}

// Simulated future manufacturer analytics preview (route /aspire/manufacturer). Synthetic data only.
import { useNavigate } from "react-router";
import { ArrowLeft, EyeOff } from "lucide-react";
import { Button } from "../ui";
import { OperationalSection } from "./OperationalSection";
import { OutcomeSimulationSection } from "./OutcomeSimulationSection";

export function ManufacturerPreview() {
  const navigate = useNavigate();
  return (
    <main className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6">
      <div className="rounded-2xl border-2 border-[#E0A100]/50 bg-[#FFF6DB] p-5">
        <div className="flex items-start gap-3">
          <EyeOff className="mt-0.5 size-6 shrink-0 text-[#7A5D0E]" />
          <div>
            <p className="font-display text-lg font-semibold text-[#5C460A] sm:text-xl">Simulated future analytics preview. Not active manufacturer access. Synthetic data only.</p>
            <p className="mt-1 text-sm text-[#7A5D0E]">This module is not part of the proposed pilot. It exists to discuss what de-identified, aggregate, consent-based reporting might look like in future and what safeguards it would need. Brands shown are fictional.</p>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" onClick={() => navigate("/aspire")}><ArrowLeft className="size-4" /> Back to demo home</Button>
        <span />
      </div>
      <OperationalSection />
      <OutcomeSimulationSection />
      <p className="pb-6 text-center text-[11px] text-[#7C8E93]">Safeguards illustrated: aggregate only, no patient identifiers, minimum cell size of 20, explicit patient consent required, no efficacy or causal claims.</p>
    </main>
  );
}

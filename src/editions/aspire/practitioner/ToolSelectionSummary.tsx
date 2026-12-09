// Counter for the ND's tool selection (lifestyle library + wellness exercises). Nudges, never blocks.
import { useAspire } from "../store";
import type { Patient } from "../types";
import { chosenTools, MIN_TOOLS } from "../lifestyle/selection";

export function ToolSelectionSummary({ patient }: { patient: Patient }) {
  const { state } = useAspire();
  const c = chosenTools(state, patient.id);
  const first = patient.name.split(" ")[0];
  const short = c.total < MIN_TOOLS;
  return (
    <div data-testid="tool-count" className={`rounded-2xl border px-4 py-3 ${short ? "border-[#E0A100]/40 bg-[#FFF3D6]" : "border-[#17A7A3]/25 bg-white"}`}>
      <p className="text-sm font-bold text-[#123F52]">{c.total} tool{c.total === 1 ? "" : "s"} chosen for {first} <span className="font-semibold text-[#7C8E93]">(choose at least {MIN_TOOLS})</span></p>
      <p className="mt-0.5 text-xs text-[#5E767E]">{c.lifestyle.length} from the lifestyle library, {c.wellness.length} wellness exercise{c.wellness.length === 1 ? "" : "s"}. {first} sees only these. {c.newCount > 0 ? `${c.newCount} marked New ${c.cutoff.sinceVisit ? "since the last visit" : "in the last 7 days"}.` : ""}</p>
      {short && <p data-testid="tool-count-note" className="mt-1.5 text-xs font-semibold text-[#7A5D0E]">Add {MIN_TOOLS - c.total} more so {first} has enough to try before the next visit.</p>}
    </div>
  );
}

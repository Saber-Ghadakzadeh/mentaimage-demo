// Patient-reported concerns requiring review. Not a chat: no reply box.
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { useAspire } from "../store";
import type { PatientSummary } from "../summary";
import { Button, Card, EmptyState, formatDate } from "../ui";
import { SectionTitle } from "./shared";

export function ConcernsPanel({ summary }: { summary: PatientSummary }) {
  const { dispatch } = useAspire();
  const reviewed = summary.periodConcerns.filter((c) => c.concernReviewed);
  return (
    <Card>
      <SectionTitle aside="Follow up through your usual clinic process (phone/email/front desk).">Concerns requiring review</SectionTitle>
      {summary.openConcerns.length === 0 ? (
        <EmptyState>No open concerns.</EmptyState>
      ) : (
        <ul className="space-y-2">
          {summary.openConcerns.map((c) => (
            <li key={c.id} className="flex flex-col gap-2 rounded-xl border border-[#B64A3C]/20 bg-[#FBE9E6]/50 p-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex gap-2.5">
                <AlertCircle className="mt-0.5 size-4 shrink-0 text-[#A03E31]" aria-hidden />
                <div>
                  <p className="text-sm text-[#20343C]">"{c.concern}"</p>
                  <p className="text-[11px] text-[#7C8E93]">Reported {formatDate(c.date)}{c.tolerability && c.tolerability !== "none" ? ` · patient marked: ${c.tolerability === "review" ? "please review" : "mild"}` : ""}</p>
                </div>
              </div>
              <Button variant="secondary" className="shrink-0" onClick={() => dispatch({ type: "markConcernReviewed", checkInId: c.id })}>
                <CheckCircle2 className="size-4" /> Mark reviewed
              </Button>
            </li>
          ))}
        </ul>
      )}
      {reviewed.length > 0 && (
        <details className="mt-3 text-xs text-[#5E767E]">
          <summary className="cursor-pointer font-semibold">Reviewed in this period ({reviewed.length})</summary>
          <ul className="mt-2 space-y-1">
            {reviewed.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-2">
                <span>{formatDate(c.date)} · "{c.concern}"</span>
                <button className="font-bold text-[#118985] hover:underline" onClick={() => dispatch({ type: "markConcernReviewed", checkInId: c.id, reviewed: false })}>Undo</button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </Card>
  );
}

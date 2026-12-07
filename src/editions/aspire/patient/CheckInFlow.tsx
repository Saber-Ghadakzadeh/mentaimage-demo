// ND monitoring check-in: one question per screen, review, submit, confirmation. Not a messaging inbox.
import { useMemo, useState } from "react";
import { ArrowLeft, CheckCircle2, Pencil, X } from "lucide-react";
import { DEMO_TODAY } from "../config";
import { selectProgram, useAspire } from "../store";
import { Button, EmptyState, Eyebrow } from "../ui";
import { buildSteps, isRequired, lastValue, type Step } from "./checkInSteps";
import { StepBody, answerSummary, followUpText, type Answers } from "./StepBody";

export function CheckInFlow({ patientId, onExit }: { patientId: string; onExit: () => void }) {
  const { state, dispatch } = useAspire();
  const program = selectProgram(state, patientId);
  const steps = useMemo(() => buildSteps(state, patientId), [state, patientId]);
  const [answers, setAnswers] = useState<Answers>(() => {
    const today = state.checkIns.find((c) => c.patientId === patientId && c.date === DEMO_TODAY);
    const done = today?.status === "completed";
    return {
      values: done ? { ...today.values } : {}, adherence: { ...today?.adherence },
      concern: done ? today.concern ?? "" : "", flag: done ? today.tolerability === "review" : false,
      unexpected: done ? today.unexpectedChange ?? "" : "", reflection: done ? today.reflection ?? "" : "",
      custom: done ? { ...today.customAnswers } : {}, followUps: {},
    };
  });
  const [pos, setPos] = useState(0); // 0..steps.length-1 = questions, steps.length = review
  const [returnToReview, setReturnToReview] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const update = (fn: (a: Answers) => Answers) => setAnswers(fn);
  const scrollTop = () => window.scrollTo({ top: 0 });

  const numberDefault = (s: Step) => {
    if (s.kind === "measure") return lastValue(state, patientId, s.measureId) ?? Math.round((s.min + s.max) / 2);
    if (s.kind === "custom") return s.min;
    return 0;
  };

  const go = (next: number) => { setPos(next); scrollTop(); };
  const advance = () => {
    const s = steps[pos];
    // Number steppers always show a value; commit it if the patient accepted the starting point.
    if (s?.kind === "measure" && s.input === "number" && answers.values[s.measureId] === undefined) {
      update((a) => ({ ...a, values: { ...a.values, [s.measureId]: numberDefault(s) } }));
    } else if (s?.kind === "custom" && s.input === "number" && answers.custom[s.key] === undefined) {
      update((a) => ({ ...a, custom: { ...a.custom, [s.key]: numberDefault(s) } }));
    }
    if (returnToReview) { setReturnToReview(false); go(steps.length); } else go(pos + 1);
  };
  const skip = () => { if (returnToReview) { setReturnToReview(false); go(steps.length); } else go(pos + 1); };
  const back = () => {
    if (pos === 0) onExit();
    else if (returnToReview) { setReturnToReview(false); go(steps.length); }
    else go(pos - 1);
  };

  const submit = () => {
    const followUpAnswers: Record<string, string> = {};
    steps.forEach((s) => { if (s.kind === "followup") { const t = followUpText(answers.followUps[s.key]); if (t) followUpAnswers[s.key] = t; } });
    const concern = answers.concern.trim();
    const custom = Object.fromEntries(Object.entries(answers.custom).filter(([, v]) => v !== ""));
    dispatch({
      type: "submitCheckIn",
      payload: {
        patientId, values: answers.values, adherence: answers.adherence,
        tolerability: answers.flag ? "review" : concern ? "mild" : "none",
        concern: concern || (answers.flag ? "Patient flagged for practitioner review (no details given)." : undefined),
        unexpectedChange: answers.unexpected, reflection: answers.reflection,
        customAnswers: Object.keys(custom).length ? custom : undefined,
        followUpAnswers: Object.keys(followUpAnswers).length ? followUpAnswers : undefined,
      },
    });
    setSubmitted(true); scrollTop();
  };

  if (!program || steps.length === 0) {
    return <div className="min-h-[70vh] p-5"><EmptyState>No check-in questions are set up yet. Your clinic will add them.</EmptyState><Button className="mt-4 w-full" onClick={onExit}>Back to home</Button></div>;
  }

  if (submitted) {
    return (
      <main className="flex min-h-[75vh] flex-col items-center justify-center bg-[#F5F8F6] px-6 py-10 text-center">
        <span className="grid size-20 place-items-center rounded-full bg-[#E5F5EC] text-[#1E8A5A]"><CheckCircle2 className="size-10" /></span>
        <h1 className="font-display mt-6 text-3xl font-semibold text-[#123F52]">Shared with your clinic</h1>
        <p className="mt-3 max-w-sm text-lg text-[#5E767E]">Thank you. Your practitioner will review your check-in with your other updates.</p>
        <p className="mt-5 max-w-sm rounded-2xl bg-[#FFF8E3] px-4 py-3 text-base font-semibold text-[#7A5D0E]">
          This is not monitored in real time. For urgent concerns, call the clinic or 911.
        </p>
        <Button onClick={onExit} className="mt-8 min-h-14 w-full max-w-sm text-base">Back to home</Button>
      </main>
    );
  }

  const onReview = pos >= steps.length;
  const step = steps[Math.min(pos, steps.length - 1)];
  const required = !onReview && isRequired(step);
  const answered = !onReview && answerSummary(step, answers) !== null;
  const progress = Math.round(((onReview ? steps.length : pos) / steps.length) * 100);

  return (
    <main className="flex min-h-[80vh] flex-col bg-[#F5F8F6]">
      <div className="border-b border-[#123F52]/10 bg-white/95 px-4 py-3 backdrop-blur">
        <div className="flex items-center gap-3">
          <button onClick={back} aria-label="Back" className="grid size-11 place-items-center rounded-full hover:bg-[#123F52]/5"><ArrowLeft className="size-5 text-[#123F52]" /></button>
          <div className="flex-1">
            <p className="text-xs font-bold text-[#5E767E]">{onReview ? "Review" : `Question ${pos + 1} of ${steps.length}`}</p>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#E3ECE9]" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
              <div className="h-full rounded-full bg-[#17A7A3] transition-[width] duration-300" style={{ width: `${progress}%` }} />
            </div>
          </div>
          <button onClick={onExit} aria-label="Close check-in" className="grid size-11 place-items-center rounded-full hover:bg-[#123F52]/5"><X className="size-5 text-[#123F52]" /></button>
        </div>
      </div>

      {onReview ? (
        <section className="flex-1 px-5 py-6">
          <Eyebrow>{program.name}</Eyebrow>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[#123F52]">Check your answers</h1>
          <ul className="mt-5 space-y-2">
            {steps.map((s, i) => {
              const summary = answerSummary(s, answers);
              return (
                <li key={s.key}>
                  <button type="button" onClick={() => { setReturnToReview(true); go(i); }}
                    className="flex w-full items-start gap-3 rounded-2xl border border-[#123F52]/10 bg-white p-4 text-left hover:border-[#17A7A3]/50">
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm text-[#5E767E]">{s.text}</span>
                      <span className={`mt-1 block text-base font-bold ${summary ? "text-[#123F52]" : "text-[#9AABAF]"}`}>{summary ?? "Skipped"}</span>
                    </span>
                    <Pencil className="mt-1 size-4 shrink-0 text-[#17A7A3]" aria-label="Edit" />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ) : (
        <section className="flex-1 px-5 py-6">
          {pos === 0 && !returnToReview && (
            <p className="mb-5 rounded-2xl bg-[#E7F7F1] px-4 py-3 text-sm leading-relaxed text-[#2F4F58]">
              This short check-in helps you and your ND understand your stress levels and how you are doing between visits.
            </p>
          )}
          <Eyebrow>{step.kind === "followup" ? "Question from your practitioner" : program.name}</Eyebrow>
          <h1 className="font-display mt-2 text-[1.7rem] font-semibold leading-snug text-[#123F52]">{step.text}</h1>
          {!required && <p className="mt-1 text-sm font-semibold text-[#7C8E93]">Optional</p>}
          <div className="mt-6"><StepBody step={step} answers={answers} update={update} numberDefault={numberDefault(step)} /></div>
        </section>
      )}

      <div className="sticky bottom-0 border-t border-[#123F52]/10 bg-white/95 px-5 py-4 backdrop-blur">
        {onReview ? (
          <Button onClick={submit} className="min-h-14 w-full text-base">Share with my clinic</Button>
        ) : (
          <div className="flex gap-3">
            {!required && !answered && <Button variant="secondary" onClick={skip} className="min-h-14 flex-1 text-base">Skip</Button>}
            <Button onClick={advance} disabled={required && !answered && !(step.kind === "measure" && step.input === "number")} className="min-h-14 flex-[2] text-base">
              {returnToReview ? "Save and review" : pos === steps.length - 1 ? "Review answers" : "Next"}
            </Button>
          </div>
        )}
      </div>
    </main>
  );
}

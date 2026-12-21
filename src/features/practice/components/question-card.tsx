"use client";
import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { PRACTICE_SIZE } from "../config";
import type { Mcq } from "../schemas";
import { InlineText, RichText } from "./rich-text";

export const LETTERS = ["A", "B", "C", "D"] as const;

function Flag({ kind }: { kind: "correct" | "yours" }) {
  return (
    <span
      aria-label={kind === "correct" ? "correct answer" : "your answer"}
      className={cn(
        "ml-auto inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[11px]",
        kind === "correct" ? "bg-ok/15 text-ok" : "bg-score-low/15 text-score-low",
      )}
    >
      {kind === "correct" ? <Check className="size-3" strokeWidth={3} /> : <X className="size-3" strokeWidth={3} />}
      <span className="hidden sm:inline">{kind === "correct" ? "correct answer" : "your answer"}</span>
    </span>
  );
}

/** One question with its options; after a pick it shows right/wrong and the explanation. */
export function QuestionCard({
  q,
  number,
  chosen,
  onChoose,
}: {
  q: Mcq;
  number: number;
  chosen: number | undefined;
  onChoose: (option: number) => void;
}) {
  const answered = chosen !== undefined;
  const right = chosen === q.answer;

  return (
    <article className="rounded-xl border border-border/70 bg-card/60 p-5 sm:p-7" aria-label={`Question ${number}`}>
      <header className="mb-4 flex items-center gap-2.5 font-mono">
        <span className="rounded-md border border-primary/40 bg-primary/15 px-2.5 py-1 text-sm font-semibold leading-none text-primary">
          Q{number}
        </span>
        <span className="text-sm text-muted-foreground">of {PRACTICE_SIZE}</span>
        {answered && (
          <span
            className={cn(
              "ml-auto inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs leading-none",
              right ? "bg-ok/15 text-ok" : "bg-score-low/15 text-score-low",
            )}
          >
            {right ? <Check className="size-3" strokeWidth={3} /> : <X className="size-3" strokeWidth={3} />}
            {right ? "correct" : "wrong"}
          </span>
        )}
      </header>
      <RichText text={q.question} className="text-base font-medium leading-relaxed sm:text-lg" />

      <ul className="mt-6 space-y-3" role="radiogroup" aria-label="Options">
        {q.options.map((opt, i) => {
          const isAnswer = i === q.answer;
          const isChosen = i === chosen;
          return (
            <li key={i}>
              <button
                type="button"
                role="radio"
                aria-checked={isChosen}
                disabled={answered}
                onClick={() => onChoose(i)}
                className={cn(
                  "flex w-full items-center gap-3.5 rounded-lg border px-4 py-3.5 text-left text-sm transition-colors sm:text-[15px]",
                  !answered && "border-border bg-background/30 hover:border-primary/70 hover:bg-primary/5",
                  answered && isAnswer && "border-ok/70 bg-ok/10",
                  answered && isChosen && !isAnswer && "border-score-low/70 bg-score-low/10",
                  answered && !isAnswer && !isChosen && "border-border/60 opacity-55",
                )}
              >
                <span
                  className={cn(
                    "grid size-7 shrink-0 place-items-center rounded-md border font-mono text-sm font-semibold",
                    answered && isAnswer ? "border-ok bg-ok text-background" : answered && isChosen ? "border-score-low bg-score-low text-background" : "border-border bg-background/40 text-muted-foreground",
                  )}
                >
                  {LETTERS[i]}
                </span>
                <span className="min-w-0 flex-1 leading-relaxed">
                  <InlineText text={opt} />
                </span>
                {answered && isAnswer && <Flag kind="correct" />}
                {answered && isChosen && !isAnswer && <Flag kind="yours" />}
              </button>
            </li>
          );
        })}
      </ul>

      {answered && (
        <div
          role="status"
          className={cn("mt-5 rounded-lg border-l-2 bg-background/40 px-4 py-3", right ? "border-ok" : "border-score-low")}
        >
          <p className={cn("flex items-center gap-1.5 font-mono text-sm font-semibold", right ? "text-ok" : "text-score-low")}>
            {right ? <Check className="size-4" strokeWidth={3} /> : <X className="size-4" strokeWidth={3} />}
            {right ? "Correct" : `Incorrect, the answer is ${LETTERS[q.answer]}`}
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            <InlineText text={q.explanation} />
          </p>
        </div>
      )}
    </article>
  );
}

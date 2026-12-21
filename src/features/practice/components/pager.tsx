"use client";
import { cn } from "@/lib/utils";
import { PRACTICE_SIZE } from "../config";
import type { Mcq } from "../schemas";

/** Numbered squares for every question, coloured by result. */
export function Pager({
  questions,
  answers,
  current,
  onGo,
}: {
  questions: Mcq[];
  answers: Record<string, number>;
  current: number;
  onGo: (index: number) => void;
}) {
  return (
    <nav aria-label="Questions" className="flex flex-wrap gap-1.5">
      {Array.from({ length: PRACTICE_SIZE }, (_, i) => {
        const q = questions[i];
        const chosen = q && q.id in answers ? answers[q.id] : undefined;
        const state = !q ? "pending" : chosen === undefined ? "open" : chosen === q.answer ? "correct" : "incorrect";
        return (
          <button
            key={i}
            type="button"
            disabled={!q}
            onClick={() => onGo(i)}
            aria-current={i === current ? "step" : undefined}
            aria-label={`Question ${i + 1}, ${state === "pending" ? "loading" : state === "open" ? "not answered" : state}`}
            className={cn(
              "grid size-8 place-items-center rounded-md border font-mono text-xs transition-colors",
              state === "pending" && "border-dashed border-border/60 text-muted-foreground/50",
              state === "open" && "border-border bg-card/60 hover:border-primary/60",
              state === "correct" && "border-ok/60 bg-ok/15 text-ok",
              state === "incorrect" && "border-score-low/60 bg-score-low/15 text-score-low",
              i === current && "ring-2 ring-primary ring-offset-2 ring-offset-background",
            )}
          >
            {i + 1}
          </button>
        );
      })}
    </nav>
  );
}

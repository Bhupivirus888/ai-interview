"use client";
import type { CSSProperties } from "react";
import { AnswerBlock, LiveAnswer, QuestionBlock } from "@/components/session/bubbles";
import type { AnswerDTO } from "@/lib/types";

const delay = (s: number): CSSProperties => ({ animationDelay: `${s}s` });

const SAMPLE_ANSWER: AnswerDTO = {
  transcript:
    "It compares the element type and key at the same position in the tree. If the key changes, React unmounts the old instance and mounts a new one.",
  durationSeconds: 24,
  score: 7,
  skipped: false,
  evaluation: {
    score: 7,
    verdict: "Correct, could go deeper.",
    whatWasGood: [],
    successKeys: [],
    coveredTags: ["Type comparison", "Key prop"],
    missingTags: ["Fiber heuristic", "Index keys bug"],
    communicationTip: "",
    idealAnswer: "-",
    spokenFeedback: "",
    followUpSuggested: false,
  },
};

/** The live session screen in miniature, built from the real session components. */
export function SessionPreview() {
  return (
    <div
      className="overflow-hidden rounded-2xl border border-border/70 bg-card/50 shadow-[0_0_80px_-30px_var(--primary)] backdrop-blur-xl"
      aria-hidden
      inert
    >
      <div className="flex items-center gap-3 border-b border-border/70 bg-card/60 px-4 py-2.5">
        <span className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-score-low/80" />
          <span className="size-2.5 rounded-full bg-score-mid/80" />
          <span className="size-2.5 rounded-full bg-score-high/80" />
        </span>
        <span className="truncate font-mono text-xs text-primary">~/frontend-developer</span>
        <span className="ml-auto rounded-md border border-border/70 bg-background/50 px-2 py-0.5 font-mono text-sm font-semibold tabular-nums">
          23:59
        </span>
      </div>
      <div className="space-y-3 p-3 text-left sm:p-4">
        <div className="reveal" style={delay(0.2)}>
          <QuestionBlock order={1} text="How does React's reconciliation decide whether to reuse or remount a component?" speaking={false} />
        </div>
        <div className="reveal" style={delay(0.9)}>
          <AnswerBlock answer={SAMPLE_ANSWER} />
        </div>
        <div className="reveal" style={delay(1.7)}>
          <QuestionBlock order={2} text="When would you reach for useMemo, and when is it a waste?" speaking />
        </div>
        <div className="reveal" style={delay(2.3)}>
          <LiveAnswer finalText="I'd use it when a calculation is expensive and its inputs" interimText="rarely change" />
        </div>
      </div>
    </div>
  );
}

"use client";
import { useEffect, useState } from "react";
import type { Phase } from "@/lib/interview/machine";
import { cn } from "@/lib/utils";

interface Props {
  phase: Phase;
  inputMode: "voice" | "text";
  speaking: boolean;
  listening: boolean;
}

function useSlow(active: boolean, ms = 10_000) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    setSlow(false);
    if (!active) return;
    const id = setTimeout(() => setSlow(true), ms);
    return () => clearTimeout(id);
  }, [active, ms]);
  return slow;
}

/** Editor-style status line: a coloured dot and what's happening right now. */
export function StatusIndicator({ phase, inputMode, speaking, listening }: Props) {
  const thinking = phase === "GENERATING_QUESTION" || phase === "EVALUATING" || phase === "ENDING";
  const slow = useSlow(thinking);
  let text = "ready";
  let dot = "bg-muted-foreground";
  let pulse = false;

  if (phase === "PAUSED") text = "paused";
  else if (speaking) [text, dot, pulse] = ["AI is speaking…", "bg-primary", true];
  else if (phase === "GENERATING_QUESTION") [text, dot, pulse] = ["preparing the next question…", "bg-muted-foreground", true];
  else if (phase === "EVALUATING") [text, dot, pulse] = ["evaluating your answer…", "bg-score-mid", true];
  else if (phase === "ENDING") [text, dot, pulse] = ["wrapping up, building your report…", "bg-muted-foreground", true];
  else if (phase === "LISTENING" && inputMode === "text") [text, dot] = ["type your answer", "bg-primary"];
  else if (phase === "LISTENING") [text, dot, pulse] = [listening ? "listening… speak now" : "starting microphone…", "bg-score-high", listening];
  else if (phase === "SHOWING_FEEDBACK") [text, dot] = ["feedback ready", "bg-score-high"];
  else if (phase === "COMPLETED") [text, dot, pulse] = ["interview complete, opening your report…", "bg-score-high", true];

  return (
    <div className="min-w-0 font-mono text-sm" aria-live="polite">
      <p className="flex items-center gap-2">
        <span className="relative flex size-2.5 shrink-0">
          {pulse && <span className={cn("absolute inset-0 animate-ping rounded-full opacity-60", dot)} />}
          <span className={cn("relative size-2.5 rounded-full", dot)} />
        </span>
        <span className="truncate">{text}</span>
      </p>
      {slow && thinking && <p className="pl-[18px] text-xs text-muted-foreground">the AI is taking longer than usual, retrying…</p>}
    </div>
  );
}

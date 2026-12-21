"use client";
import { Pause, Play, Plus, SkipForward, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatClock, timerLevel } from "@/lib/interview/timer";
import { LANGUAGE_LABELS, type Language } from "@/lib/schemas/enums";
import { cn } from "@/lib/utils";

const TIMER_TONE = {
  normal: "text-foreground",
  warning: "text-score-mid",
  danger: "text-score-low",
} as const;

interface Props {
  role: string;
  language: Language;
  remainingMs: number;
  questionNumber: number;
  paused: boolean;
  canPause: boolean;
  canSkip: boolean;
  overtime: boolean;
  onPauseToggle: () => void;
  onExtend: () => void;
  onSkip: () => void;
  onEnd: () => void;
}

const slug = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "interview";

export function TopBar(p: Props) {
  const level = timerLevel(p.remainingMs);
  return (
    <div className="border-b border-border/60 bg-background/70 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2 sm:px-6">
        <div className="flex w-full min-w-0 items-baseline justify-between gap-3 font-mono text-sm sm:block sm:w-auto sm:flex-1">
          <p className="truncate" title={p.role}>
            <span className="text-primary">~/{slug(p.role)}</span>
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {p.questionNumber > 0 ? `question ${p.questionNumber}` : "starting"}
            <span className="hidden sm:inline"> / {LANGUAGE_LABELS[p.language].toLowerCase()}</span>
          </p>
        </div>

        <div
          className={cn("rounded-md border border-border/70 bg-card/60 px-3 py-0.5 font-mono text-2xl font-semibold tabular-nums", TIMER_TONE[level], level === "danger" && !p.paused && "animate-pulse")}
          role="timer"
          aria-label={`Time left ${formatClock(p.remainingMs)}`}
        >
          {p.overtime ? "overtime" : formatClock(p.remainingMs)}
        </div>

        <div className="ml-auto flex items-center gap-1 font-mono [&_button]:h-8 [&_button]:border [&_button]:border-border/70 [&_button]:bg-card/40 [&_button]:text-xs">
          <Button variant="ghost" size="sm" onClick={p.onPauseToggle} disabled={!p.canPause && !p.paused} aria-keyshortcuts="P" title="Pause (P)">
            {p.paused ? <Play /> : <Pause />}
            <span className="hidden sm:inline">{p.paused ? "resume" : "pause"}</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={p.onExtend} aria-label="Add 5 minutes" title="Add 5 minutes">
            <Plus />
            <span>5m</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={p.onSkip} disabled={!p.canSkip} title="Skip this question">
            <SkipForward />
            <span className="hidden sm:inline">skip</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={p.onEnd} className="text-destructive hover:text-destructive" title="End interview">
            <Square />
            <span className="hidden sm:inline">end</span>
          </Button>
        </div>
      </div>
    </div>
  );
}

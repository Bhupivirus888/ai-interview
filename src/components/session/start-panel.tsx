"use client";
import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatClock, totalMs } from "@/lib/interview/timer";
import { INTERVIEW_TYPE_LABELS, LANGUAGE_LABELS, LEVEL_LABELS } from "@/lib/schemas/enums";
import type { SessionDTO } from "@/lib/types";

/** A click is required before speaking: browsers block speech without a user gesture. */
export function StartPanel({ session, inputMode, onStart }: { session: SessionDTO; inputMode: "voice" | "text"; onStart: () => void }) {
  const resuming = session.questions.length > 0;
  const remaining = Math.max(0, totalMs(session.durationMinutes, session.extraMinutes) - session.elapsedSeconds * 1000);
  const config: [string, string][] = [
    ["role", session.role],
    ["level", LEVEL_LABELS[session.level]],
    ["type", INTERVIEW_TYPE_LABELS[session.interviewType]],
    ["language", LANGUAGE_LABELS[session.language]],
    ["answer by", inputMode === "voice" ? "voice" : "typing"],
    resuming ? ["progress", `${session.questions.length} question(s), ${formatClock(remaining)} left`] : ["time", `${session.durationMinutes} min`],
  ];

  return (
    <main className="mx-auto max-w-xl px-4 py-16">
      <h1 className="text-2xl font-semibold tracking-tight">{resuming ? "Pick up where you left off" : "Ready when you are"}</h1>

      <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 rounded-lg border bg-card p-4 font-mono text-sm">
        {config.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="truncate">{v}</dd>
          </div>
        ))}
      </dl>

      <ul className="mt-6 space-y-2 text-sm text-muted-foreground">
        <li>
          {inputMode === "voice"
            ? "Answer out loud. Your answer is sent after 4 seconds of silence, or press “I'm done answering”."
            : "Type your answer after each question and press send."}
        </li>
        <li>The timer stops while the AI is thinking.</li>
        <li className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs">
          <span><kbd className="rounded border px-1">space</kbd> done</span>
          <span><kbd className="rounded border px-1">p</kbd> pause</span>
          <span><kbd className="rounded border px-1">r</kbd> repeat question</span>
        </li>
      </ul>

      <Button size="lg" className="mt-8 font-mono" onClick={onStart}>
        <Play /> {resuming ? "resume interview" : "begin interview"}
      </Button>
    </main>
  );
}

"use client";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { useInterviewStore } from "@/lib/interview/store";
import type { SessionMachine } from "@/lib/interview/use-session-machine";
import { AnswerBlock, Indented, LiveAnswer, QuestionBlock } from "./bubbles";

function Pending({ text }: { text: string }) {
  return (
    <Indented>
      <p className="animate-pulse font-mono text-sm text-muted-foreground">
        {text}
      </p>
    </Indented>
  );
}

export function ChatList({ m }: { m: SessionMachine }) {
  const pendingTranscript = useInterviewStore((s) => s.pendingTranscript);
  const endRef = useRef<HTMLDivElement>(null);
  const phase =
    m.machine.phase === "PAUSED" ? m.machine.resumeTo : m.machine.phase;
  const lastIndex = m.questions.length - 1;
  const live = m.speech.finalText + m.speech.interimText + m.textDraft;
  const lastAnswer = m.questions.at(-1)?.answer;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [m.questions.length, lastAnswer, live, phase, m.error]);

  return (
    <div className="mx-auto max-w-6xl px-2 py-4 sm:px-6 sm:py-6">
      <div
        className="space-y-8 rounded-xl border border-border/40 bg-card/15 p-2.5 sm:p-8"
        role="log"
        aria-label="Interview conversation"
      >
        {m.questions.map((q, i) => {
          const isCurrent = i === lastIndex;
          const answered =
            !!q.answer && (!!q.answer.evaluation || q.answer.skipped);
          return (
            <section key={q.id} className="space-y-2.5 sm:space-y-3">
              <QuestionBlock
                order={q.order}
                text={q.text}
                speaking={
                  isCurrent &&
                  phase === "SPEAKING_QUESTION" &&
                  m.speech.speaking
                }
              />
              {answered && <AnswerBlock answer={q.answer!} />}
              {isCurrent &&
                !answered &&
                phase === "LISTENING" &&
                m.inputMode === "voice" && (
                  <LiveAnswer
                    finalText={m.speech.finalText}
                    interimText={m.speech.interimText}
                  />
                )}
              {isCurrent && !answered && phase === "EVALUATING" && (
                <LiveAnswer finalText={pendingTranscript} reviewing />
              )}
            </section>
          );
        })}

        {phase === "GENERATING_QUESTION" && !m.error && (
          <Pending
            text={
              m.questions.length
                ? "preparing the next question…"
                : "preparing your first question…"
            }
          />
        )}

        {m.error && (
          <Indented>
            <div
              role="alert"
              className="flex flex-wrap items-center gap-3 border-l-2 border-destructive pl-4"
            >
              <p className="flex-1 text-sm">
                <span className="font-mono text-destructive">error: </span>
                {m.error.message}
              </p>
              <Button
                size="sm"
                variant="outline"
                className="font-mono"
                onClick={m.actions.retry}
              >
                retry
              </Button>
            </div>
          </Indented>
        )}
        <div ref={endRef} />
      </div>
    </div>
  );
}

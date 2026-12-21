"use client";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Flag as FlagIcon, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { DIFFICULTY_LABELS, PRACTICE_SIZE } from "../config";
import { scorePractice } from "../score";
import { usePractice } from "../store";
import { usePracticeLoader } from "../use-practice-loader";
import { Pager } from "./pager";
import { QuestionCard } from "./question-card";

export function PracticeRunner() {
  const { topic, difficulty, questions, answers, current, choose, go, finish, reset } = usePractice();
  const { loading, error, retry } = usePracticeLoader();
  const [confirmFinish, setConfirmFinish] = useState(false);

  const q = questions[current];
  const score = scorePractice(questions, answers);
  const allDone = questions.length >= PRACTICE_SIZE && score.answered === questions.length;
  const atLast = current >= PRACTICE_SIZE - 1;
  const canNext = current < questions.length - 1 || (current === questions.length - 1 && questions.length < PRACTICE_SIZE);
  const unanswered = PRACTICE_SIZE - score.answered;

  // Keyboard: A–D or 1–4 to pick, ←/→ to move, Enter for next.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.metaKey || e.ctrlKey || e.altKey) return;
      const s = usePractice.getState();
      const cur = s.questions[s.current];
      const key = e.key.toLowerCase();
      const pick = "abcd".indexOf(key) >= 0 ? "abcd".indexOf(key) : "1234".indexOf(key);
      if (cur && pick >= 0 && !(cur.id in s.answers)) choose(cur.id, pick);
      else if (key === "arrowleft") go(s.current - 1);
      else if (key === "arrowright" || (key === "enter" && cur && cur.id in s.answers)) go(s.current + 1);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [choose, go]);

  const onFinish = () => {
    if (unanswered > 0 && !confirmFinish) return setConfirmFinish(true);
    finish();
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-mono text-sm text-primary" title={topic}>
            ~/practice/{topic.toLowerCase().replace(/\s+/g, "-")}
          </p>
          <p className="mt-0.5 font-mono text-xs text-muted-foreground">
            {DIFFICULTY_LABELS[difficulty].toLowerCase()} / {score.answered} of {PRACTICE_SIZE} answered /{" "}
            <span className="text-ok">{score.correct} correct</span> / <span className="text-score-low">{score.incorrect} wrong</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" className="font-mono text-muted-foreground" onClick={reset}>
            new topic
          </Button>
          <Button size="sm" variant="destructive" className="font-mono dark:text-background" onClick={onFinish}>
            <FlagIcon />
            {confirmFinish && unanswered > 0 ? `finish with ${unanswered} unanswered?` : "finish"}
          </Button>
        </div>
      </header>

      <Pager questions={questions} answers={answers} current={current} onGo={go} />

      {q ? (
        <QuestionCard key={q.id} q={q} number={current + 1} chosen={answers[q.id]} onChoose={(o) => choose(q.id, o)} />
      ) : error ? (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-l-2 border-destructive bg-card/60 p-5">
          <p className="flex-1 text-sm">
            <span className="font-mono text-destructive">error: </span>
            {error}
          </p>
          <Button size="sm" variant="outline" className="font-mono" onClick={retry}>
            retry
          </Button>
        </div>
      ) : (
        <div className="space-y-3 rounded-xl border border-border/70 bg-card/60 p-6" aria-busy>
          <p className="animate-pulse font-mono text-sm text-muted-foreground">
            {questions.length === 0 ? `writing questions on ${topic}…` : "loading the next questions…"}
          </p>
          <Skeleton className="h-5 w-4/5" />
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-11 w-full" />
          ))}
        </div>
      )}

      {error && q && (
        <p className="font-mono text-xs text-destructive">
          {error}{" "}
          <button className="underline" onClick={retry}>
            retry
          </button>
        </p>
      )}

      <footer className="flex items-center justify-between gap-3">
        <Button variant="outline" className="font-mono" disabled={current === 0} onClick={() => go(current - 1)}>
          <ArrowLeft /> prev
        </Button>
        <span className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
          {loading && <Loader2 className="size-3.5 animate-spin" aria-label="Loading more questions" />}
          {current + 1} / {PRACTICE_SIZE}
        </span>
        {atLast || allDone ? (
          <Button className="font-mono" onClick={onFinish}>
            see result <ArrowRight />
          </Button>
        ) : (
          <Button className="font-mono" disabled={!canNext} onClick={() => go(current + 1)}>
            next <ArrowRight />
          </Button>
        )}
      </footer>

      <p className="hidden font-mono text-xs text-muted-foreground sm:block">keys: a–d to answer / ← → to move / enter for next</p>
    </div>
  );
}

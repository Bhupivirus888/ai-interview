"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, LogOut, Minus, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { cn } from "@/lib/utils";
import { DIFFICULTY_LABELS } from "../config";
import type { Mcq } from "../schemas";
import { scorePractice } from "../score";
import { usePractice } from "../store";
import { LETTERS } from "./question-card";
import { InlineText, RichText } from "./rich-text";

const PAGE_SIZE = 5;
type Filter = "all" | "incorrect" | "skipped";

function verdict(pct: number) {
  if (pct >= 90) return { label: "excellent", tone: "text-ok" };
  if (pct >= 70) return { label: "good", tone: "text-add" };
  if (pct >= 50) return { label: "fair", tone: "text-score-mid" };
  return { label: "needs practice", tone: "text-score-low" };
}

function Ring({ pct, tone }: { pct: number; tone: string }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <div className={cn("relative size-36 shrink-0", tone)}>
      <svg viewBox="0 0 120 120" className="size-36 -rotate-90" aria-hidden>
        <circle cx="60" cy="60" r={r} fill="none" stroke="currentColor" strokeOpacity="0.15" strokeWidth="8" />
        <circle cx="60" cy="60" r={r} fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} />
      </svg>
      <span className="absolute inset-0 grid place-items-center font-mono text-3xl font-semibold">{pct}%</span>
    </div>
  );
}

function ReviewItem({ q, number, chosen }: { q: Mcq; number: number; chosen: number | undefined }) {
  const state = chosen === undefined ? "skipped" : chosen === q.answer ? "correct" : "incorrect";
  return (
    <li
      className={cn(
        "rounded-lg border border-l-2 border-border/70 bg-card/60 p-4",
        state === "correct" ? "border-l-ok" : state === "incorrect" ? "border-l-score-low" : "border-l-border",
      )}
    >
      <div className="mb-2 flex items-center gap-2 font-mono text-xs">
        <span className="text-primary">q{number}</span>
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2 py-0.5",
            state === "correct" ? "bg-ok/15 text-ok" : state === "incorrect" ? "bg-score-low/15 text-score-low" : "bg-muted text-muted-foreground",
          )}
        >
          {state === "correct" ? <Check className="size-3" strokeWidth={3} /> : state === "incorrect" ? <X className="size-3" strokeWidth={3} /> : <Minus className="size-3" />}
          {state}
        </span>
      </div>
      <RichText text={q.question} className="text-sm font-medium leading-relaxed sm:text-[15px]" />
      <div className="mt-3 space-y-1.5 text-sm">
        <p className="flex gap-2">
          <span className="w-24 shrink-0 font-mono text-xs leading-5 text-ok">correct</span>
          <span>
            <b className="font-mono">{LETTERS[q.answer]}.</b> <InlineText text={q.options[q.answer]} />
          </span>
        </p>
        {state === "incorrect" && (
          <p className="flex gap-2">
            <span className="w-24 shrink-0 font-mono text-xs leading-5 text-score-low">your answer</span>
            <span className="text-muted-foreground">
              <b className="font-mono">{LETTERS[chosen!]}.</b> <InlineText text={q.options[chosen!]} />
            </span>
          </p>
        )}
        <p className="flex gap-2">
          <span className="w-24 shrink-0 font-mono text-xs leading-5 text-muted-foreground">why</span>
          <span className="text-muted-foreground">
            <InlineText text={q.explanation} />
          </span>
        </p>
      </div>
    </li>
  );
}

export function PracticeResult() {
  const { topic, difficulty, questions, answers, startedAt, finishedAt, restart, reset } = usePractice();
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>("all");
  const [page, setPage] = useState(0);

  const s = scorePractice(questions, answers);
  const pct = s.total ? Math.round((s.correct / s.total) * 100) : 0;
  const v = verdict(pct);
  const seconds = startedAt && finishedAt ? Math.round((finishedAt - startedAt) / 1000) : 0;

  const items = questions
    .map((q, i) => ({ q, i }))
    .filter(({ q }) => (filter === "all" ? true : filter === "skipped" ? !(q.id in answers) : q.id in answers && answers[q.id] !== q.answer));
  const pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const safePage = Math.min(page, pages - 1);
  const shown = items.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);

  return (
    <div className="space-y-8">
      <section className="flex flex-col items-center gap-6 rounded-xl border border-border/70 bg-card/60 p-6 backdrop-blur-xl sm:flex-row sm:p-8">
        <Ring pct={pct} tone={v.tone} />
        <div className="min-w-0 flex-1 text-center sm:text-left">
          <p className="font-mono text-sm text-primary">{topic}</p>
          <h2 className={cn("mt-1 text-3xl font-semibold", v.tone)}>{v.label}</h2>
          <p className="mt-1 text-muted-foreground">
            {s.correct} of {s.total} correct / {DIFFICULTY_LABELS[difficulty].toLowerCase()} / {Math.floor(seconds / 60)}m {seconds % 60}s
          </p>
          <dl className="mt-4 flex flex-wrap justify-center gap-2 font-mono text-xs sm:justify-start">
            <div className="rounded-full bg-ok/15 px-3 py-1 text-ok">{s.correct} correct</div>
            <div className="rounded-full bg-score-low/15 px-3 py-1 text-score-low">{s.incorrect} incorrect</div>
            <div className="rounded-full bg-muted px-3 py-1 text-muted-foreground">{s.skipped} skipped</div>
          </dl>
          <div className="mt-5 flex flex-wrap justify-center gap-2 sm:justify-start">
            <Button className="font-mono" onClick={restart}>
              <RotateCcw /> practice again
            </Button>
            <Button variant="outline" className="font-mono" onClick={reset}>
              new topic
            </Button>
            {/* The result is already saved in recent results, so leaving loses nothing. */}
            <Button
              variant="ghost"
              className="border border-score-low/30 bg-score-low/10 font-mono text-score-low hover:bg-score-low/20 hover:text-score-low"
              onClick={() => {
                reset();
                router.push("/");
              }}
            >
              <LogOut className="rotate-180" /> exit
            </Button>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-semibold">Review</h3>
          <Segmented
            label="Show"
            options={[
              { value: "all", label: `All (${s.total})` },
              { value: "incorrect", label: `Incorrect (${s.incorrect})` },
              { value: "skipped", label: `Skipped (${s.skipped})` },
            ]}
            value={filter}
            onChange={(f) => {
              setFilter(f as Filter);
              setPage(0);
            }}
          />
        </div>

        {shown.length ? (
          <ol className="space-y-3">
            {shown.map(({ q, i }) => (
              <ReviewItem key={q.id} q={q} number={i + 1} chosen={answers[q.id]} />
            ))}
          </ol>
        ) : (
          <p className="rounded-lg border border-dashed border-border/70 p-6 text-center font-mono text-sm text-muted-foreground">nothing here</p>
        )}

        {pages > 1 && (
          <nav aria-label="Review pages" className="flex items-center justify-between gap-3">
            <Button variant="outline" size="sm" className="font-mono" disabled={safePage === 0} onClick={() => setPage(safePage - 1)}>
              <ArrowLeft /> prev
            </Button>
            <div className="flex gap-1.5">
              {Array.from({ length: pages }, (_, p) => (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  aria-current={p === safePage ? "page" : undefined}
                  className={cn(
                    "grid size-8 place-items-center rounded-md border font-mono text-xs",
                    p === safePage ? "border-primary bg-primary/10 text-primary" : "border-border hover:border-primary/60",
                  )}
                >
                  {p + 1}
                </button>
              ))}
            </div>
            <Button variant="outline" size="sm" className="font-mono" disabled={safePage >= pages - 1} onClick={() => setPage(safePage + 1)}>
              next <ArrowRight />
            </Button>
          </nav>
        )}
      </section>
    </div>
  );
}

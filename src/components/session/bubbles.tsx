import { memo } from "react";
import { Check, Plus, User } from "lucide-react";
import { PlasmaMark } from "@/components/brand/plasma-logo";
import type { AnswerDTO } from "@/lib/types";
import { cn } from "@/lib/utils";
import { GRADE_BORDER, ScoreRing, gradeFor } from "./score-ring";

function SpeakingBars() {
  return (
    <span className="inline-flex h-3 items-end gap-0.5" aria-label="Speaking">
      {[0, 0.15, 0.3, 0.45].map((d) => (
        <span key={d} className="eq-bar w-0.5 rounded-full bg-primary" style={{ height: "100%", animationDelay: `${d}s` }} />
      ))}
    </span>
  );
}

/** The interviewer's avatar: the Plasma mark, which orbits while the AI speaks. */
function AiAvatar({ speaking }: { speaking: boolean }) {
  return (
    <span
      className={cn(
        "grid size-8 shrink-0 place-items-center rounded-full border border-primary/40 bg-primary/10",
        speaking && "shadow-[0_0_14px_-2px_var(--primary)]",
      )}
      aria-hidden
    >
      <PlasmaMark className="size-6" still={!speaking} />
    </span>
  );
}

function YouAvatar() {
  return (
    <span className="grid size-8 shrink-0 place-items-center rounded-full border border-border bg-muted text-muted-foreground" aria-hidden>
      <User className="size-4" />
    </span>
  );
}

/** A bordered transcript block: mono gutter on the left, content on the right. */
function Block({ gutter, className, children }: { gutter: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        "grid gap-2.5 rounded-lg border border-l-2 border-border/70 bg-card/50 p-3 sm:grid-cols-[6.5rem_1fr] sm:gap-6 sm:p-5",
        className,
      )}
    >
      <div className="flex items-center gap-3 font-mono text-xs sm:flex-col sm:items-start sm:gap-2">{gutter}</div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export const QuestionBlock = memo(function QuestionBlock({ text, order, speaking }: { text: string; order: number; speaking: boolean }) {
  return (
    <Block
      className="border-l-primary/70"
      gutter={
        <span className="flex flex-wrap items-center gap-2 text-primary">
          <AiAvatar speaking={speaking} />
          <span>
            q{order} <span className="text-muted-foreground">› ai</span>
          </span>
          {speaking && <SpeakingBars />}
        </span>
      }
    >
      <p className="text-[15px] font-medium leading-relaxed sm:text-[17px]">{text}</p>
    </Block>
  );
});

/** Indents answer blocks under their question. */
export function Indented({ children }: { children: React.ReactNode }) {
  return <div className="ml-3 sm:ml-12">{children}</div>;
}

/** Answer layout. The side slot (score ring or status) sits top-right of the header
    on mobile and in a full-height left column, behind a divider, on desktop. */
function AnswerShell({ side, border, children }: { side: React.ReactNode; border: string; children: React.ReactNode }) {
  return (
    <Indented>
      <div
        className={cn(
          "grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-3 rounded-lg border border-l-2 border-border/70 bg-card/50 p-3",
          "[grid-template-areas:'head_side'_'body_body']",
          "sm:grid-cols-[7.5rem_1fr] sm:items-stretch sm:gap-0 sm:p-0 sm:[grid-template-areas:'side_head'_'side_body']",
          border,
        )}
      >
        <div className="[grid-area:side] sm:flex sm:items-center sm:justify-center sm:border-r sm:border-border/60 sm:py-5">{side}</div>
        <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground [grid-area:head] sm:px-5 sm:pt-4">
          <YouAvatar />
          your answer
        </div>
        <div className="min-w-0 [grid-area:body] sm:px-5 sm:pt-2.5 sm:pb-4">{children}</div>
      </div>
    </Indented>
  );
}

/** The answer while it is being spoken or typed, or while it is reviewed. */
export function LiveAnswer({ finalText, interimText, reviewing }: { finalText: string; interimText?: string; reviewing?: boolean }) {
  const empty = !finalText && !interimText;
  return (
    <AnswerShell
      border="border-l-border"
      side={
        <span className={cn("font-mono text-xs text-muted-foreground", reviewing ? "animate-pulse" : "text-primary")}>
          {reviewing ? "reviewing…" : "● live"}
        </span>
      }
    >
      <p className={cn("whitespace-pre-wrap text-sm leading-relaxed sm:text-[15px]", !reviewing && "caret")}>
        {empty ? <span className="font-mono text-muted-foreground">listening</span> : finalText}
        {interimText && <span className="text-muted-foreground"> {interimText}</span>}
      </p>
    </AnswerShell>
  );
}

/** Short capsule titles; falls back to the first words of the longer feedback lines. */
function tags(short: string[], long: string[]): string[] {
  if (short.length) return short;
  return long.map((x) => {
    const words = x.split(/\s+/);
    return words.length > 5 ? `${words.slice(0, 5).join(" ")}…` : x;
  });
}

function Capsule({ kind, children }: { kind: "covered" | "missing"; children: React.ReactNode }) {
  const covered = kind === "covered";
  return (
    <li
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-xs",
        covered ? "border-ok/30 bg-ok/10 text-ok" : "border-score-mid/30 bg-score-mid/10 text-score-mid",
      )}
    >
      {covered ? <Check className="size-3" strokeWidth={3} aria-label="Covered:" /> : <Plus className="size-3" strokeWidth={3} aria-label="Missing:" />}
      {children}
    </li>
  );
}

/** A finished answer: score ring, transcript, and covered / missing capsules. */
export const AnswerBlock = memo(function AnswerBlock({ answer }: { answer: AnswerDTO }) {
  const e = answer.evaluation;
  if (answer.skipped || !e) {
    return (
      <AnswerShell border="border-l-border" side={<span className="font-mono text-xs text-muted-foreground">skipped</span>}>
        <p className="font-mono text-sm text-muted-foreground">no answer, scored 0</p>
      </AnswerShell>
    );
  }
  const covered = tags(e.coveredTags, e.whatWasGood);
  const missing = tags(e.missingTags, e.successKeys);

  return (
    <AnswerShell border={GRADE_BORDER[gradeFor(e.score)]} side={<ScoreRing score={e.score} />}>
      <p className="whitespace-pre-wrap text-sm leading-relaxed sm:text-[15px]">{answer.transcript || "(no answer)"}</p>
      {(covered.length > 0 || missing.length > 0) && (
        <ul className="mt-3 flex flex-wrap gap-2 border-t border-border/60 pt-3" aria-label="What you covered and missed">
          {covered.map((t, i) => (
            <Capsule key={`c${i}`} kind="covered">{t}</Capsule>
          ))}
          {missing.map((t, i) => (
            <Capsule key={`m${i}`} kind="missing">{t}</Capsule>
          ))}
        </ul>
      )}
    </AnswerShell>
  );
});

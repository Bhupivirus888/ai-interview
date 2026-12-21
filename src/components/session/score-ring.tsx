import { cn } from "@/lib/utils";

export type Grade = "bad" | "fair" | "good" | "best" | "perfect";

export function gradeFor(score: number): Grade {
  if (score >= 10) return "perfect";
  if (score >= 9) return "best";
  if (score >= 7) return "good";
  if (score >= 5) return "fair";
  return "bad";
}

/** Text colour per grade; the ring uses currentColor. */
export const GRADE_TEXT: Record<Grade, string> = {
  bad: "text-score-low",
  fair: "text-score-mid",
  good: "text-add",
  best: "text-ok",
  perfect: "text-ok",
};

export const GRADE_BORDER: Record<Grade, string> = {
  bad: "border-l-score-low",
  fair: "border-l-score-mid",
  good: "border-l-add",
  best: "border-l-ok",
  perfect: "border-l-ok",
};

const R = 22;
const C = 2 * Math.PI * R;

export function ScoreRing({ score }: { score: number }) {
  const grade = gradeFor(score);
  const shown = Number.isInteger(score) ? score : score.toFixed(1);
  return (
    <div className={cn("flex items-center gap-2 sm:flex-col sm:gap-1", GRADE_TEXT[grade])} aria-label={`Score ${shown} out of 10, ${grade}`}>
      <div className={cn("relative size-14 rounded-full sm:size-16", grade === "perfect" && "shadow-[0_0_24px_-4px_var(--ok)]")}>
        <svg viewBox="0 0 52 52" className="size-14 -rotate-90 sm:size-16" aria-hidden>
          <circle cx="26" cy="26" r={R} fill="none" stroke="currentColor" strokeOpacity="0.15" strokeWidth="4" />
          <circle
            cx="26"
            cy="26"
            r={R}
            fill="none"
            stroke="currentColor"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={C * (1 - Math.min(10, Math.max(0, score)) / 10)}
          />
        </svg>
        <span className="absolute inset-0 grid place-items-center font-mono leading-none" aria-hidden>
          <span className="flex items-baseline">
            <span className={cn("font-semibold", Number.isInteger(score) ? "text-base sm:text-lg" : "text-sm")}>{shown}</span>
            <span className="text-[11px] opacity-80">/10</span>
          </span>
        </span>
      </div>
      <span className="font-mono text-xs font-medium" aria-hidden>
        {grade}
      </span>
    </div>
  );
}

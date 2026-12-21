import { cn, SCORE_CLASSES, scoreBand } from "@/lib/utils";

export function ScoreBadge({ score, className, size = "md" }: { score: number; className?: string; size?: "md" | "lg" }) {
  return (
    <span
      className={cn(
        "inline-flex items-baseline gap-0.5 rounded-md border font-mono font-semibold tabular-nums",
        size === "lg" ? "px-3 py-1 text-lg" : "px-2.5 py-0.5 text-sm",
        SCORE_CLASSES[scoreBand(score)],
        className,
      )}
      aria-label={`Score ${score} out of 10`}
    >
      {score}
      <span className="text-xs font-normal opacity-80">/10</span>
    </span>
  );
}

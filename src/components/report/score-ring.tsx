import { cn, scoreBand } from "@/lib/utils";

const STROKE = { low: "stroke-score-low", mid: "stroke-score-mid", high: "stroke-score-high" } as const;

export function ScoreRing({ score, size = 148 }: { score: number; size?: number }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  const band = scoreBand(score);
  return (
    <div className="relative" style={{ width: size, height: size }} role="img" aria-label={`Overall score ${score} out of 10`}>
      <svg viewBox="0 0 100 100" className="-rotate-90" width={size} height={size}>
        <circle cx="50" cy="50" r={r} fill="none" strokeWidth="9" className="stroke-muted" />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.min(10, Math.max(0, score)) / 10)}
          className={cn("transition-[stroke-dashoffset] duration-700", STROKE[band])}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <span className="text-4xl font-bold tabular-nums">{score.toFixed(1)}</span>
          <span className="block text-xs text-muted-foreground">out of 10</span>
        </div>
      </div>
    </div>
  );
}

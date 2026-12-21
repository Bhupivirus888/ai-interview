"use client";
import { cn } from "@/lib/utils";
import { DIFFICULTY_LABELS } from "../config";
import { KEEP_RESULTS, usePracticeHistory } from "../history";

function tone(pct: number) {
  return pct >= 80 ? "text-ok" : pct >= 50 ? "text-primary" : "text-score-low";
}

/** The last KEEP_RESULTS practice results from this browser. Picking one fills in its topic. */
export function RecentResults({ onPick }: { onPick: (topic: string) => void }) {
  const { results, clear } = usePracticeHistory();
  if (results.length === 0) return null;

  return (
    <section className="mt-8">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="text-sm font-medium">
          Recent results <span className="font-mono text-xs text-muted-foreground">last {KEEP_RESULTS}</span>
        </h2>
        <button type="button" onClick={clear} className="font-mono text-xs text-muted-foreground hover:text-foreground">
          clear
        </button>
      </div>
      <ul className="divide-y divide-border/60 overflow-hidden rounded-xl border border-border/70 bg-card/50 backdrop-blur-xl">
        {results.map((r) => {
          const pct = r.total ? Math.round((r.correct / r.total) * 100) : 0;
          return (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => onPick(r.topic)}
                title="Practise this topic again"
                className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-muted/40"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-mono text-sm">{r.topic}</span>
                  <span className="block text-xs text-muted-foreground">
                    {DIFFICULTY_LABELS[r.difficulty].toLowerCase()} /{" "}
                    {new Date(r.finishedAt).toLocaleDateString(undefined, { day: "numeric", month: "short" })}
                  </span>
                </span>
                <span className={cn("font-mono text-sm font-semibold tabular-nums", tone(pct))}>
                  {r.correct}/{r.total}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

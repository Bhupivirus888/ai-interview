import Link from "next/link";
import { Check, X } from "lucide-react";

/**
 * Homepage promo for the Practice MCQs feature (src/features/practice).
 * Remove this component together with that feature.
 */
export function PracticePromo() {
  return (
    <section className="mt-24 grid gap-10 rounded-2xl border border-border/70 bg-card/40 p-6 backdrop-blur-xl sm:p-10 lg:grid-cols-2 lg:items-center">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Warm up with quick MCQs.</h2>
        <p className="mt-3 max-w-md text-muted-foreground">
          Pick any topic and get 25 questions. You see the right answer, and why, as soon as you choose. No resume needed.
        </p>
        <Link
          href="/practice"
          className="mt-6 inline-flex h-10 items-center rounded-md bg-ok px-5 font-mono text-sm font-semibold text-background shadow-[0_0_24px_-8px_var(--ok)] transition-opacity hover:opacity-90"
        >
          start practice
        </Link>
      </div>

      <div className="rounded-xl border border-border/70 bg-background/40 p-5" aria-hidden inert>
        <p className="flex items-center gap-2.5 font-mono">
          <span className="rounded-md border border-primary/40 bg-primary/15 px-2.5 py-1 text-sm font-semibold leading-none text-primary">Q4</span>
          <span className="text-sm text-muted-foreground">of 25</span>
        </p>
        <p className="mt-3 font-medium">
          What does <code className="rounded bg-muted px-1 py-0.5 font-mono text-[0.9em]">typeof null</code> return in JavaScript?
        </p>
        <ul className="mt-4 space-y-2 text-sm">
          <li className="flex items-center gap-3 rounded-lg border border-ok/70 bg-ok/10 px-3 py-2.5">
            <span className="grid size-6 place-items-center rounded-md bg-ok font-mono text-xs font-semibold text-background">A</span>
            &quot;object&quot;
            <Check className="ml-auto size-4 text-ok" strokeWidth={3} />
          </li>
          <li className="flex items-center gap-3 rounded-lg border border-score-low/70 bg-score-low/10 px-3 py-2.5">
            <span className="grid size-6 place-items-center rounded-md bg-score-low font-mono text-xs font-semibold text-background">B</span>
            &quot;null&quot;
            <X className="ml-auto size-4 text-score-low" strokeWidth={3} />
          </li>
          <li className="flex items-center gap-3 rounded-lg border border-border/60 px-3 py-2.5 opacity-55">
            <span className="grid size-6 place-items-center rounded-md border border-border font-mono text-xs">C</span>
            &quot;undefined&quot;
          </li>
        </ul>
      </div>
    </section>
  );
}

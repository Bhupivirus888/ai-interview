import { CheckCircle2, KeyRound, Lightbulb } from "lucide-react";
import { ScoreBadge } from "@/components/session/score-badge";
import { CATEGORY_LABELS } from "./labels";
import type { QuestionDTO } from "@/lib/types";

function Section({ title, icon, children, open }: { title: string; icon: React.ReactNode; children: React.ReactNode; open?: boolean }) {
  return (
    <details open={open} className="rounded-lg bg-muted/40 px-3 py-2">
      <summary className="flex cursor-pointer items-center gap-1.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-ring">
        {icon} {title}
      </summary>
      <div className="mt-2 text-sm leading-relaxed">{children}</div>
    </details>
  );
}

const List = ({ items }: { items: string[] }) =>
  items.length ? (
    <ul className="list-disc space-y-1 pl-5">
      {items.map((x, i) => (
        <li key={i}>{x}</li>
      ))}
    </ul>
  ) : (
    <p className="text-muted-foreground">-</p>
  );

export function QuestionReview({ questions }: { questions: QuestionDTO[] }) {
  const reviewed = questions.filter((q) => q.answer && (q.answer.evaluation || q.answer.skipped));
  if (!reviewed.length) return <p className="text-sm text-muted-foreground">No answered questions.</p>;
  return (
    <ol className="space-y-4">
      {reviewed.map((q) => {
        const a = q.answer!;
        const e = a.evaluation;
        return (
          <li key={q.id} className="print-break space-y-3 rounded-xl border bg-card p-4">
            <div className="flex flex-wrap items-start gap-3">
              <ScoreBadge score={a.skipped ? 0 : a.score} />
              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted-foreground">
                  q{q.order} / {CATEGORY_LABELS[q.category].toLowerCase()} / {q.topic} / {q.difficulty}
                </p>
                <p className="font-medium">{q.text}</p>
              </div>
            </div>
            <div className="rounded-lg border-l-4 border-primary/50 bg-muted/30 px-3 py-2 text-sm">
              <p className="mb-0.5 text-xs font-medium text-muted-foreground">Your answer</p>
              <p className="whitespace-pre-wrap">{a.skipped ? "Skipped" : a.transcript || "(no answer)"}</p>
            </div>
            {e && !a.skipped && (
              <div className="space-y-2">
                {e.verdict && <p className="text-sm">{e.verdict}</p>}
                <Section title="What was good" icon={<CheckCircle2 className="size-4 text-score-high" />}>
                  <List items={e.whatWasGood} />
                </Section>
                <Section title="Success keys: you should also explain" icon={<KeyRound className="size-4 text-primary" />}>
                  <List items={e.successKeys} />
                </Section>
                <Section title="Ideal answer" icon={<Lightbulb className="size-4 text-score-mid" />}>
                  <p>{e.idealAnswer}</p>
                </Section>
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

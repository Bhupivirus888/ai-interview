import { CalendarDays, CheckCircle2, Clock, ListChecks, Star, Target } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import type { Report } from "@/lib/schemas/llm";
import type { SessionDTO } from "@/lib/types";
import { formatDate, formatMinutes } from "@/lib/utils";
import { BulletCard } from "./bullet-card";
import { ScoreRing } from "./score-ring";

export function answeredCount(session: SessionDTO): number {
  return session.questions.filter((q) => q.answer && (q.answer.evaluation || q.answer.skipped)).length;
}

export function SimpleReport({ session, report }: { session: SessionDTO; report: Report }) {
  return (
    <div className="space-y-5">
      <Card className="print-break">
        <CardContent className="flex flex-col items-center gap-6 pt-5 sm:flex-row sm:items-center">
          <ScoreRing score={report.overallScore} />
          <div className="flex-1 text-center sm:text-left">
            <p className="text-sm text-muted-foreground">Readiness</p>
            <p className="text-2xl font-bold">{report.readiness}</p>
            <p className="mt-3 leading-relaxed">{report.summary}</p>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-5 md:grid-cols-2">
        <BulletCard title="Your strengths" items={report.strengths.slice(0, 3)} icon={CheckCircle2} tone="text-score-high" />
        <BulletCard title="Work on these" items={report.improvements.slice(0, 3)} icon={Target} tone="text-score-mid" />
      </div>

      <BulletCard title="Top tips for your real interview" items={report.topTips.slice(0, 3)} icon={Star} tone="text-primary" />

      <Card className="print-break">
        <CardContent className="grid gap-4 pt-5 text-sm sm:grid-cols-3">
          <p className="flex items-center gap-2">
            <Clock className="size-4 text-muted-foreground" /> Time used: <strong>{formatMinutes(session.elapsedSeconds)}</strong>
          </p>
          <p className="flex items-center gap-2">
            <ListChecks className="size-4 text-muted-foreground" /> Questions answered: <strong>{answeredCount(session)}</strong>
          </p>
          <p className="flex items-center gap-2">
            <CalendarDays className="size-4 text-muted-foreground" /> {formatDate(session.startedAt ?? session.createdAt)}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

import { MessagesSquare } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Report } from "@/lib/schemas/llm";
import type { SessionDTO } from "@/lib/types";
import { cn } from "@/lib/utils";
import { QuestionScoreChart, TopicScoreChart } from "./charts";
import { PRIORITY_CLASSES } from "./labels";
import { QuestionReview } from "./question-review";
import { SimpleReport } from "./simple-report";

export function FullReport({ session, report }: { session: SessionDTO; report: Report }) {
  const scored = session.questions
    .filter((q) => q.answer && (q.answer.evaluation || q.answer.skipped))
    .map((q) => ({ order: q.order, text: q.text, score: q.answer!.skipped ? 0 : q.answer!.score }));

  return (
    <div className="space-y-5">
      <SimpleReport session={session} report={report} />

      {scored.length > 0 && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card className="print-break">
            <CardHeader>
              <CardTitle className="text-base">Score per question</CardTitle>
            </CardHeader>
            <CardContent>
              <QuestionScoreChart data={scored} />
            </CardContent>
          </Card>
          <Card className="print-break">
            <CardHeader>
              <CardTitle className="text-base">Score per topic</CardTitle>
            </CardHeader>
            <CardContent>
              {report.topicScores.length ? <TopicScoreChart data={report.topicScores} /> : <p className="text-sm text-muted-foreground">No topic data.</p>}
            </CardContent>
          </Card>
        </div>
      )}

      <Card className="print-break">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <MessagesSquare className="size-5 text-primary" /> Communication
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 text-sm sm:grid-cols-3">
          {(["clarity", "confidence", "structure"] as const).map((k) => (
            <div key={k}>
              <p className="mb-1 font-medium capitalize">{k}</p>
              <p className="text-muted-foreground">{report.communication[k]}</p>
            </div>
          ))}
        </CardContent>
      </Card>

      {report.studyPlan.length > 0 && (
        <Card className="print-break">
          <CardHeader>
            <CardTitle className="text-base">Study plan</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-muted-foreground">
                <tr>
                  <th className="py-2 pr-3 font-medium">Topic</th>
                  <th className="py-2 pr-3 font-medium">What to study</th>
                  <th className="py-2 font-medium">Priority</th>
                </tr>
              </thead>
              <tbody>
                {report.studyPlan.map((s, i) => (
                  <tr key={i} className="border-t align-top">
                    <td className="py-2 pr-3 font-medium">{s.topic}</td>
                    <td className="py-2 pr-3">{s.whatToStudy}</td>
                    <td className="py-2">
                      <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium capitalize", PRIORITY_CLASSES[s.priority])}>{s.priority}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      <section>
        <h2 className="mb-3 text-lg font-semibold">Question-by-question review</h2>
        <QuestionReview questions={session.questions} />
      </section>
    </div>
  );
}

import "server-only";
import { generateJSON } from "@/lib/llm";
import { finalReportPrompt, type ReportTurn } from "@/lib/prompts";
import { InterviewTypeSchema, LanguageSchema, LevelSchema } from "@/lib/schemas/enums";
import { EvaluationSchema, ReportSchema, readinessFromScore, type Report } from "@/lib/schemas/llm";
import { safeJSON, type SessionWithQuestions } from "./serialize";
import { averageScore } from "./sessions";

/** Questions that count towards the score: evaluated answers and skips. */
export function scoredTurns(session: SessionWithQuestions): ReportTurn[] {
  return session.questions
    .filter((q) => q.answer && (q.answer.evaluationJson || q.answer.skipped))
    .map((q) => {
      const evaluation = safeJSON(q.answer!.evaluationJson, EvaluationSchema);
      return {
        order: q.order,
        question: q.text,
        topic: q.topic,
        category: q.category,
        transcript: q.answer!.transcript,
        skipped: q.answer!.skipped,
        score: q.answer!.skipped ? 0 : q.answer!.score,
        verdict: evaluation?.verdict,
        successKeys: evaluation?.successKeys,
        communicationTip: evaluation?.communicationTip,
      };
    });
}

function emptyReport(): Report {
  return {
    overallScore: 0,
    readiness: "Not ready",
    summary: "The interview ended before any question was answered, so there is nothing to score yet. Start a new session and answer a few questions to get detailed feedback.",
    strengths: [],
    improvements: ["Answer at least a few questions to get feedback"],
    topicScores: [],
    communication: { clarity: "-", confidence: "-", structure: "-" },
    studyPlan: [],
    topTips: ["Find a quiet place and use Chrome or Edge for voice mode", "Speak in full sentences", "Use examples from your own projects"],
  };
}

export async function generateReport(session: SessionWithQuestions): Promise<{ report: Report; overallScore: number }> {
  const turns = scoredTurns(session);
  if (turns.length === 0) return { report: emptyReport(), overallScore: 0 };

  const overallScore = averageScore(turns.map((t) => t.score));
  const report = await generateJSON(
    finalReportPrompt(
      {
        role: session.role,
        level: LevelSchema.parse(session.level),
        interviewType: InterviewTypeSchema.parse(session.interviewType),
        language: LanguageSchema.parse(session.language),
        minutesUsed: Math.max(1, Math.round(session.elapsedSeconds / 60)),
        overallScore,
      },
      turns,
    ),
    ReportSchema,
    { timeoutMs: 45_000, retries: 2, temperature: 0.3, label: "final_report" },
  );
  // Never trust the model with the number itself.
  return { report: { ...report, overallScore, readiness: readinessFromScore(overallScore) }, overallScore };
}

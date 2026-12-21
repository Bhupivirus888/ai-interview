import type { InterviewType, Language, Level } from "@/lib/schemas/enums";
import { clip, languageRule } from "./language";

export const TASK_FINAL_REPORT = "TASK: FINAL_REPORT";

export interface ReportTurn {
  order: number;
  question: string;
  topic: string;
  category: string;
  transcript: string;
  skipped: boolean;
  score: number;
  verdict?: string;
  successKeys?: string[];
  communicationTip?: string;
}

export interface ReportSessionInfo {
  role: string;
  level: Level;
  interviewType: InterviewType;
  language: Language;
  minutesUsed: number;
  overallScore: number;
}

export function finalReportPrompt(session: ReportSessionInfo, turns: ReportTurn[]): string {
  const body = turns
    .map(
      (t) =>
        `Q${t.order} [${t.category} | ${t.topic}] score ${t.skipped ? "0 (skipped)" : `${t.score}/10`}\n` +
        `Question: ${clip(t.question, 300)}\n` +
        `Answer: ${t.skipped ? "(skipped)" : clip(t.transcript, 900) || "(empty)"}\n` +
        (t.verdict ? `Verdict: ${clip(t.verdict, 200)}\n` : "") +
        (t.successKeys?.length ? `Missed: ${t.successKeys.slice(0, 4).join("; ")}\n` : "") +
        (t.communicationTip ? `Communication: ${clip(t.communicationTip, 200)}\n` : ""),
    )
    .join("\n");

  return `${TASK_FINAL_REPORT}
Write the final feedback report for a completed mock interview.

${languageRule(session.language)}

SESSION
- Role: ${session.role} | Level: ${session.level} | Type: ${session.interviewType}
- Interview time used: ${session.minutesUsed} minutes | Questions: ${turns.length}
- overallScore (already computed, use EXACTLY this value): ${session.overallScore}

QUESTIONS, ANSWERS AND EVALUATIONS
${body}

RULES
- Base everything on the evidence above. Be specific, kind and practical.
- readiness must match the overall score: below 4.5 "Not ready", 4.5-6.4 "Needs practice", 6.5-7.9 "Almost ready", 8+ "Interview ready".
- summary: 3-4 plain-language sentences.
- strengths and improvements: 3 bullets each.
- topicScores: one entry per distinct topic (use the topic names above), score = average of that topic's question scores.
- communication: one sentence each for clarity, confidence and structure.
- studyPlan: 3-6 items, highest priority first.
- topTips: the 3 most important tips for the next real interview.

Return JSON with exactly this shape:
{
  "overallScore": number,
  "readiness": "Not ready" | "Needs practice" | "Almost ready" | "Interview ready",
  "summary": string,
  "strengths": string[],
  "improvements": string[],
  "topicScores": [{ "topic": string, "score": number }],
  "communication": { "clarity": string, "confidence": string, "structure": string },
  "studyPlan": [{ "topic": string, "whatToStudy": string, "priority": "high" | "medium" | "low" }],
  "topTips": string[]
}`;
}

import { z } from "zod";
import { CATEGORIES, DIFFICULTIES } from "./enums";
import { caseInsensitiveEnum, looseStringArray, score10 } from "./helpers";

/** Output of nextQuestionPrompt. */
export const NextQuestionSchema = z.object({
  question: z.string().trim().min(5),
  category: caseInsensitiveEnum(CATEGORIES, true),
  topic: z.string().trim().min(1),
  difficulty: caseInsensitiveEnum(DIFFICULTIES),
  // Spec asks for 3–6; accept a couple more and trim rather than failing the call.
  expectedPoints: looseStringArray.pipe(z.array(z.string()).min(2)).transform((a) => a.slice(0, 6)),
  spokenIntro: z.preprocess((v) => (v === null || v === "" ? undefined : v), z.string().trim().optional()),
});
export type NextQuestion = z.infer<typeof NextQuestionSchema>;

/** Output of evaluateAnswerPrompt. */
export const EvaluationSchema = z.object({
  score: score10,
  verdict: z.string().trim().min(1),
  whatWasGood: looseStringArray,
  successKeys: looseStringArray,
  /** Short 1–4 word titles for the session screen's capsules. Older answers may not have them. */
  coveredTags: looseStringArray.default([]),
  missingTags: looseStringArray.default([]),
  communicationTip: z.preprocess((v) => v ?? "", z.string().trim()),
  idealAnswer: z.string().trim().min(1),
  spokenFeedback: z.string().trim().min(1),
  followUpSuggested: z.preprocess((v) => v === true || v === "true", z.boolean()),
});
export type Evaluation = z.infer<typeof EvaluationSchema>;

export const READINESS = ["Not ready", "Needs practice", "Almost ready", "Interview ready"] as const;
export const PRIORITIES = ["high", "medium", "low"] as const;

/** Output of finalReportPrompt. overallScore is always overwritten by the server-side average. */
export const ReportSchema = z.object({
  overallScore: score10,
  readiness: z.preprocess((v) => {
    if (typeof v !== "string") return v;
    const match = READINESS.find((r) => r.toLowerCase() === v.trim().toLowerCase());
    return match ?? v;
  }, z.enum(READINESS)),
  summary: z.string().trim().min(1),
  strengths: looseStringArray,
  improvements: looseStringArray,
  topicScores: z.array(z.object({ topic: z.coerce.string().trim(), score: score10 })).default([]),
  communication: z.object({
    clarity: z.coerce.string().default(""),
    confidence: z.coerce.string().default(""),
    structure: z.coerce.string().default(""),
  }),
  studyPlan: z
    .array(
      z.object({
        topic: z.coerce.string().trim(),
        whatToStudy: z.coerce.string().trim(),
        priority: caseInsensitiveEnum(PRIORITIES).catch("medium"),
      }),
    )
    .default([]),
  topTips: looseStringArray,
});
export type Report = z.infer<typeof ReportSchema>;
export type Readiness = (typeof READINESS)[number];

export function readinessFromScore(score: number): Readiness {
  if (score >= 8) return "Interview ready";
  if (score >= 6.5) return "Almost ready";
  if (score >= 4.5) return "Needs practice";
  return "Not ready";
}

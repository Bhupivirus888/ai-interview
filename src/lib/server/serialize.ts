import "server-only";
import type { Answer, Question, Session } from "@prisma/client";
import { CategorySchema, DifficultySchema, InterviewTypeSchema, LanguageSchema, LevelSchema, SessionStatusSchema } from "@/lib/schemas/enums";
import { EvaluationSchema, ReportSchema } from "@/lib/schemas/llm";
import type { AnswerDTO, QuestionDTO, SessionDTO } from "@/lib/types";

export function safeJSON<T>(text: string | null | undefined, schema: { safeParse(v: unknown): { success: boolean; data?: T } }): T | null {
  if (!text) return null;
  try {
    const r = schema.safeParse(JSON.parse(text));
    return r.success ? (r.data as T) : null;
  } catch {
    return null;
  }
}

function stringArray(text: string): string[] {
  try {
    const v = JSON.parse(text);
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
}

export function serializeAnswer(a: Answer): AnswerDTO {
  return {
    transcript: a.transcript,
    durationSeconds: a.durationSeconds,
    score: a.score,
    skipped: a.skipped,
    evaluation: safeJSON(a.evaluationJson, EvaluationSchema),
  };
}

export function serializeQuestion(q: Question & { answer?: Answer | null }): QuestionDTO {
  return {
    id: q.id,
    order: q.order,
    text: q.text,
    spokenIntro: q.spokenIntro,
    category: CategorySchema.catch("TECHNICAL").parse(q.category),
    topic: q.topic,
    difficulty: DifficultySchema.catch("medium").parse(q.difficulty),
    expectedPoints: stringArray(q.expectedPointsJson),
    askedAt: q.askedAt.toISOString(),
    answer: q.answer ? serializeAnswer(q.answer) : null,
  };
}

export type SessionWithQuestions = Session & { questions: (Question & { answer: Answer | null })[] };

export function serializeSession(s: SessionWithQuestions): SessionDTO {
  return {
    id: s.id,
    resumeId: s.resumeId,
    role: s.role,
    level: LevelSchema.parse(s.level),
    interviewType: InterviewTypeSchema.parse(s.interviewType),
    language: LanguageSchema.parse(s.language),
    durationMinutes: s.durationMinutes,
    extraMinutes: s.extraMinutes,
    elapsedSeconds: s.elapsedSeconds,
    jobDescription: s.jobDescription,
    status: SessionStatusSchema.parse(s.status),
    startedAt: s.startedAt?.toISOString() ?? null,
    endedAt: s.endedAt?.toISOString() ?? null,
    createdAt: s.createdAt.toISOString(),
    overallScore: s.overallScore,
    report: safeJSON(s.reportJson, ReportSchema),
    questions: [...s.questions].sort((a, b) => a.order - b.order).map(serializeQuestion),
  };
}

import "server-only";
import { Prisma } from "@prisma/client";
import { averageSecondsPerQuestion, estimateQuestionsLeft, shouldAskAnotherQuestion } from "@/lib/interview/pacing";
import { generateJSON } from "@/lib/llm";
import { clip, nextQuestionPrompt, type PreviousTurn } from "@/lib/prompts";
import { InterviewTypeSchema, LanguageSchema, LevelSchema } from "@/lib/schemas/enums";
import { EvaluationSchema, NextQuestionSchema } from "@/lib/schemas/llm";
import { EMPTY_PROFILE, ProfileSchema } from "@/lib/schemas/profile";
import type { QuestionDTO } from "@/lib/types";
import { prisma } from "./db";
import { safeJSON, serializeQuestion, type SessionWithQuestions } from "./serialize";

export type NextQuestionResult = { done: true } | { done: false; question: QuestionDTO };

/**
 * Returns the pending (unanswered) question if there is one, otherwise generates and saves
 * the next question, or { done: true } when there isn't enough time for another one.
 */
export async function nextQuestion(session: SessionWithQuestions, elapsedSeconds: number): Promise<NextQuestionResult> {
  const pending = session.questions.find((q) => !q.answer);
  if (pending) return { done: false, question: serializeQuestion(pending) };

  const totalSeconds = (session.durationMinutes + session.extraMinutes) * 60;
  const remainingSeconds = Math.max(0, totalSeconds - elapsedSeconds);
  const answered = session.questions.length;
  const avg = averageSecondsPerQuestion(elapsedSeconds, answered, session.durationMinutes);
  if (!shouldAskAnotherQuestion(remainingSeconds, avg)) return { done: true };

  const resume = await prisma.resume.findUnique({ where: { id: session.resumeId }, select: { profileJson: true } });
  const profile = safeJSON(resume?.profileJson, ProfileSchema) ?? EMPTY_PROFILE;

  const previous: PreviousTurn[] = session.questions.map((q) => {
    const evaluation = safeJSON(q.answer?.evaluationJson, EvaluationSchema);
    return {
      order: q.order,
      question: q.text,
      category: q.category,
      topic: q.topic,
      score: q.answer ? q.answer.score : null,
      skipped: q.answer?.skipped ?? false,
      answerSummary: [evaluation?.verdict, clip(q.answer?.transcript, 160)].filter(Boolean).join(" | "),
    };
  });

  const generated = await generateJSON(
    nextQuestionPrompt({
      profile,
      role: session.role,
      level: LevelSchema.parse(session.level),
      interviewType: InterviewTypeSchema.parse(session.interviewType),
      jobDescription: session.jobDescription,
      language: LanguageSchema.parse(session.language),
      previous,
      remainingMinutes: remainingSeconds / 60,
      questionNumber: answered + 1,
      estimatedQuestionsLeft: estimateQuestionsLeft(remainingSeconds, avg),
    }),
    NextQuestionSchema,
    { timeoutMs: 20_000, retries: 2, temperature: 0.7, label: "next_question" },
  );

  // Enforce "never more than one follow-up in a row" even if the model ignores it.
  const lastCategory = session.questions.at(-1)?.category;
  const category = generated.category === "FOLLOW_UP" && lastCategory === "FOLLOW_UP" ? "TECHNICAL" : generated.category;

  try {
    const created = await prisma.question.create({
      data: {
        sessionId: session.id,
        order: answered + 1,
        text: generated.question,
        spokenIntro: generated.spokenIntro ?? null,
        category: answered === 0 ? "INTRO" : category,
        topic: generated.topic.slice(0, 80),
        difficulty: generated.difficulty,
        expectedPointsJson: JSON.stringify(generated.expectedPoints),
      },
    });
    return { done: false, question: serializeQuestion({ ...created, answer: null }) };
  } catch (err) {
    // A concurrent request already created this question: return that one.
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      const existing = await prisma.question.findFirst({
        where: { sessionId: session.id, order: answered + 1 },
        include: { answer: true },
      });
      if (existing) return { done: false, question: serializeQuestion(existing) };
    }
    throw err;
  }
}

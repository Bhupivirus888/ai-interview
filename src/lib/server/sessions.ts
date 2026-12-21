import "server-only";
import { notFound } from "./api";
import { prisma } from "./db";
import type { SessionWithQuestions } from "./serialize";

const withQuestions = { questions: { include: { answer: true }, orderBy: { order: "asc" as const } } };

/** Loads a session with questions + answers, 404 if it does not belong to the user. */
export async function getOwnedSession(id: string, userId: string): Promise<SessionWithQuestions> {
  const session = await prisma.session.findUnique({ where: { id }, include: withQuestions });
  if (!session || session.userId !== userId) throw notFound("Session not found");
  return session;
}

/** Only ever move elapsed time forward (protects against stale client clocks). */
export function nextElapsed(current: number, reported: number | undefined): number {
  return reported === undefined ? current : Math.max(current, reported);
}

/** Average of answer scores (skipped answers count as 0), rounded to one decimal. */
export function averageScore(scores: number[]): number {
  if (scores.length === 0) return 0;
  return Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10;
}

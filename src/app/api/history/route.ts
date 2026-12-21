import { InterviewTypeSchema, LanguageSchema, LevelSchema, SessionStatusSchema } from "@/lib/schemas/enums";
import { ok, route } from "@/lib/server/api";
import { prisma } from "@/lib/server/db";
import { KEEP_SESSIONS } from "@/lib/server/retention";
import { peekUserId } from "@/lib/server/user";
import type { HistoryItemDTO } from "@/lib/types";

export const GET = route("history.list", async () => {
  const userId = await peekUserId();
  if (!userId) return ok({ sessions: [] });
  const rows = await prisma.session.findMany({
    where: { userId, status: { not: "SETUP" } },
    orderBy: { createdAt: "desc" },
    take: KEEP_SESSIONS,
    include: { _count: { select: { questions: true } } },
  });
  const sessions: HistoryItemDTO[] = rows.map((s) => ({
    id: s.id,
    role: s.role,
    level: LevelSchema.parse(s.level),
    interviewType: InterviewTypeSchema.parse(s.interviewType),
    language: LanguageSchema.parse(s.language),
    durationMinutes: s.durationMinutes,
    extraMinutes: s.extraMinutes,
    elapsedSeconds: s.elapsedSeconds,
    status: SessionStatusSchema.parse(s.status),
    overallScore: s.overallScore,
    questionCount: s._count.questions,
    createdAt: s.createdAt.toISOString(),
  }));
  return ok({ sessions });
});

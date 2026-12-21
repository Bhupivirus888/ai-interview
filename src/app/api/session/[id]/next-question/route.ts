import { NextQuestionInputSchema } from "@/lib/schemas/api";
import { HttpError, getId, ok, parseBody, route } from "@/lib/server/api";
import { prisma } from "@/lib/server/db";
import { nextQuestion } from "@/lib/server/questions";
import { getOwnedSession, nextElapsed } from "@/lib/server/sessions";
import { getUserId } from "@/lib/server/user";

type Ctx = { params: Promise<{ id: string }> };

export const POST = route<Ctx>("session.next_question", async (req, ctx) => {
  const userId = await getUserId();
  const session = await getOwnedSession(await getId(ctx), userId);
  const { elapsedSeconds } = await parseBody(req, NextQuestionInputSchema);
  if (session.status !== "LIVE" && session.status !== "PAUSED") {
    throw new HttpError(409, "This interview is not running", "not_live");
  }
  const elapsed = nextElapsed(session.elapsedSeconds, elapsedSeconds);
  if (elapsed !== session.elapsedSeconds) {
    await prisma.session.update({ where: { id: session.id }, data: { elapsedSeconds: elapsed } });
  }
  return ok(await nextQuestion(session, elapsed));
});

import { AnswerInputSchema } from "@/lib/schemas/api";
import { HttpError, getId, ok, parseBody, route } from "@/lib/server/api";
import { submitAnswer } from "@/lib/server/answers";
import { prisma } from "@/lib/server/db";
import { getOwnedSession, nextElapsed } from "@/lib/server/sessions";
import { getUserId } from "@/lib/server/user";

type Ctx = { params: Promise<{ id: string }> };

export const POST = route<Ctx>("session.answer", async (req, ctx) => {
  const userId = await getUserId();
  const session = await getOwnedSession(await getId(ctx), userId);
  const input = await parseBody(req, AnswerInputSchema);
  if (session.status === "COMPLETED" || session.status === "ABANDONED") {
    throw new HttpError(409, "This interview has already ended", "ended");
  }
  const elapsed = nextElapsed(session.elapsedSeconds, input.elapsedSeconds);
  if (elapsed !== session.elapsedSeconds) {
    await prisma.session.update({ where: { id: session.id }, data: { elapsedSeconds: elapsed } });
  }
  const answer = await submitAnswer(session, input);
  return ok({ answer });
});

import { ExtendSchema } from "@/lib/schemas/api";
import { MAX_DURATION } from "@/lib/schemas/enums";
import { HttpError, getId, ok, parseBody, route } from "@/lib/server/api";
import { prisma } from "@/lib/server/db";
import { getOwnedSession } from "@/lib/server/sessions";
import { getUserId } from "@/lib/server/user";

type Ctx = { params: Promise<{ id: string }> };

export const POST = route<Ctx>("session.extend", async (req, ctx) => {
  const userId = await getUserId();
  const session = await getOwnedSession(await getId(ctx), userId);
  const { minutes } = await parseBody(req, ExtendSchema);
  if (session.status === "COMPLETED" || session.status === "ABANDONED") {
    throw new HttpError(409, "This interview has already ended", "ended");
  }
  if (session.extraMinutes + minutes > MAX_DURATION * 2) {
    throw new HttpError(400, "That's enough extra time for one session", "too_long");
  }
  const updated = await prisma.session.update({
    where: { id: session.id },
    data: { extraMinutes: { increment: minutes } },
    select: { extraMinutes: true },
  });
  return ok({ extraMinutes: updated.extraMinutes });
});

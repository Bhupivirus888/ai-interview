import { HttpError, getId, ok, route } from "@/lib/server/api";
import { prisma } from "@/lib/server/db";
import { getOwnedSession } from "@/lib/server/sessions";
import { pruneUserSessionsSafely } from "@/lib/server/retention";
import { getUserId } from "@/lib/server/user";

type Ctx = { params: Promise<{ id: string }> };

export const POST = route<Ctx>("session.start", async (_req, ctx) => {
  const userId = await getUserId();
  const session = await getOwnedSession(await getId(ctx), userId);
  if (session.status === "COMPLETED" || session.status === "ABANDONED") {
    throw new HttpError(409, "This interview has already ended", "ended");
  }
  await prisma.session.update({
    where: { id: session.id },
    data: { status: "LIVE", startedAt: session.startedAt ?? new Date() },
  });
  await pruneUserSessionsSafely(userId);
  return ok({ status: "LIVE" });
});

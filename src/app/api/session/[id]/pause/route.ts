import { ElapsedSchema } from "@/lib/schemas/api";
import { getId, ok, parseBody, route } from "@/lib/server/api";
import { prisma } from "@/lib/server/db";
import { getOwnedSession, nextElapsed } from "@/lib/server/sessions";
import { getUserId } from "@/lib/server/user";

type Ctx = { params: Promise<{ id: string }> };

export const POST = route<Ctx>("session.pause", async (req, ctx) => {
  const userId = await getUserId();
  const session = await getOwnedSession(await getId(ctx), userId);
  const { elapsedSeconds } = await parseBody(req, ElapsedSchema);
  if (session.status !== "LIVE") return ok({ status: session.status });
  await prisma.session.update({
    where: { id: session.id },
    data: { status: "PAUSED", elapsedSeconds: nextElapsed(session.elapsedSeconds, elapsedSeconds) },
  });
  return ok({ status: "PAUSED" });
});

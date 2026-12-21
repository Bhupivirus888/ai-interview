import { getId, ok, route } from "@/lib/server/api";
import { prisma } from "@/lib/server/db";
import { getOwnedSession } from "@/lib/server/sessions";
import { getUserId } from "@/lib/server/user";

type Ctx = { params: Promise<{ id: string }> };

export const POST = route<Ctx>("session.resume", async (_req, ctx) => {
  const userId = await getUserId();
  const session = await getOwnedSession(await getId(ctx), userId);
  if (session.status !== "PAUSED") return ok({ status: session.status });
  await prisma.session.update({ where: { id: session.id }, data: { status: "LIVE" } });
  return ok({ status: "LIVE" });
});

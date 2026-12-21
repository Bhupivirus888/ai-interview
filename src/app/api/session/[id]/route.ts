import { getId, ok, route } from "@/lib/server/api";
import { serializeSession } from "@/lib/server/serialize";
import { getOwnedSession } from "@/lib/server/sessions";
import { getUserId } from "@/lib/server/user";

type Ctx = { params: Promise<{ id: string }> };

export const GET = route<Ctx>("session.get", async (_req, ctx) => {
  const userId = await getUserId();
  const session = await getOwnedSession(await getId(ctx), userId);
  return ok(serializeSession(session));
});

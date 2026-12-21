import { ElapsedSchema } from "@/lib/schemas/api";
import { getId, ok, parseBody, route } from "@/lib/server/api";
import { prisma } from "@/lib/server/db";
import { log } from "@/lib/log";
import { generateReport, scoredTurns } from "@/lib/server/report";
import { serializeSession } from "@/lib/server/serialize";
import { averageScore, getOwnedSession, nextElapsed } from "@/lib/server/sessions";
import { getUserId } from "@/lib/server/user";

type Ctx = { params: Promise<{ id: string }> };

/**
 * Marks the session completed and generates the report once. Safe to call again:
 * a completed session without a report (e.g. the AI failed) retries generation.
 */
export const POST = route<Ctx>("session.end", async (req, ctx) => {
  const userId = await getUserId();
  const id = await getId(ctx);
  const { elapsedSeconds } = await parseBody(req, ElapsedSchema);
  let session = await getOwnedSession(id, userId);

  if (session.status === "COMPLETED" && session.reportJson) return ok(serializeSession(session));

  if (session.status !== "COMPLETED") {
    await prisma.session.update({
      where: { id },
      data: {
        status: "COMPLETED",
        endedAt: new Date(),
        elapsedSeconds: nextElapsed(session.elapsedSeconds, elapsedSeconds),
        // Saved now so history shows a score even if report generation fails.
        overallScore: averageScore(scoredTurns(session).map((t) => t.score)),
      },
    });
    session = await getOwnedSession(id, userId);
  }

  const { report, overallScore } = await generateReport(session).catch((err: unknown) => {
    log.warn("report.failed", { sessionId: id });
    throw err;
  });
  await prisma.session.update({
    where: { id },
    data: { reportJson: JSON.stringify(report), overallScore },
  });
  return ok(serializeSession(await getOwnedSession(id, userId)));
});

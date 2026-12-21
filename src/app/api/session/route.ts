import { CreateSessionSchema } from "@/lib/schemas/api";
import { DEFAULT_ROLE, ProfileSchema } from "@/lib/schemas/profile";
import { notFound, ok, parseBody, route } from "@/lib/server/api";
import { prisma } from "@/lib/server/db";
import { pruneUserSessionsSafely } from "@/lib/server/retention";
import { getUserId } from "@/lib/server/user";

export const POST = route("session.create", async (req) => {
  const userId = await getUserId();
  const input = await parseBody(req, CreateSessionSchema);
  const resume = await prisma.resume.findUnique({ where: { id: input.resumeId }, select: { userId: true, profileJson: true } });
  if (!resume || resume.userId !== userId) throw notFound("Resume not found. Please upload it again.");

  const role = input.role ?? roleFromProfile(resume.profileJson);
  const session = await prisma.session.create({
    data: {
      userId,
      resumeId: input.resumeId,
      role,
      level: input.level,
      interviewType: input.interviewType,
      language: input.language,
      durationMinutes: input.durationMinutes,
      jobDescription: input.jobDescription || null,
      status: "SETUP",
    },
    select: { id: true },
  });
  await pruneUserSessionsSafely(userId);
  return ok({ id: session.id }, 201);
});

/** The target role defaults to the current role found in the resume. */
function roleFromProfile(profileJson: string): string {
  try {
    const parsed = ProfileSchema.safeParse(JSON.parse(profileJson));
    const role = parsed.success ? parsed.data.currentRole.trim() : "";
    return role.length >= 2 ? role.slice(0, 120) : DEFAULT_ROLE;
  } catch {
    return DEFAULT_ROLE;
  }
}

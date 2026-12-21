import { UpdateProfileSchema } from "@/lib/schemas/api";
import { EMPTY_PROFILE, ProfileSchema } from "@/lib/schemas/profile";
import { getId, notFound, ok, parseBody, route } from "@/lib/server/api";
import { prisma } from "@/lib/server/db";
import { safeJSON } from "@/lib/server/serialize";
import { getUserId } from "@/lib/server/user";

type Ctx = { params: Promise<{ id: string }> };

async function ownedResume(id: string, userId: string) {
  const resume = await prisma.resume.findUnique({ where: { id }, select: { userId: true, fileName: true, profileJson: true } });
  if (!resume || resume.userId !== userId) throw notFound("Resume not found");
  return resume;
}

export const GET = route<Ctx>("resume.get", async (_req, ctx) => {
  const userId = await getUserId();
  const id = await getId(ctx);
  const resume = await ownedResume(id, userId);
  return ok({ id, fileName: resume.fileName, profile: safeJSON(resume.profileJson, ProfileSchema) ?? EMPTY_PROFILE });
});

export const PATCH = route<Ctx>("resume.update", async (req, ctx) => {
  const userId = await getUserId();
  const id = await getId(ctx);
  const { profile } = await parseBody(req, UpdateProfileSchema);
  const resume = await ownedResume(id, userId);
  await prisma.resume.update({ where: { id }, data: { profileJson: JSON.stringify(profile) } });
  return ok({ id, fileName: resume.fileName, profile });
});

/**
 * Called when the user exits setup. Removes unstarted (SETUP) sessions made from this
 * resume, then the resume itself unless a real interview still uses it: deleting it
 * would cascade to that interview (e.g. a resume reused through "practice again").
 */
export const DELETE = route<Ctx>("resume.discard", async (_req, ctx) => {
  const userId = await getUserId();
  const id = await getId(ctx);
  await ownedResume(id, userId);
  await prisma.session.deleteMany({ where: { resumeId: id, userId, status: "SETUP" } });
  const inUse = await prisma.session.count({ where: { resumeId: id } });
  if (inUse === 0) await prisma.resume.delete({ where: { id } });
  return ok({ deleted: inUse === 0 });
});

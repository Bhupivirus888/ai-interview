import "server-only";
import { cookies } from "next/headers";
import { prisma } from "./db";
import { USER_TTL_MS, isExpired, scheduleCleanup } from "./retention";

const COOKIE = "iai_uid";
const UID_PATTERN = /^[0-9a-f-]{36}$/i;

/** A cookie id counts only while its user row exists and is younger than the TTL. */
async function liveUserId(id: string | undefined): Promise<string | null> {
  if (!id || !UID_PATTERN.test(id)) return null;
  const user = await prisma.user.findUnique({ where: { id }, select: { createdAt: true } });
  return user && !isExpired(user.createdAt) ? id : null;
}

/**
 * Anonymous user id stored in an httpOnly cookie (no login in v1). The cookie and the
 * user both expire USER_TTL_DAYS after creation; expired users' data is cleaned up.
 * Must be called from a route handler (it may set a cookie).
 */
export async function getUserId(): Promise<string> {
  scheduleCleanup();
  const jar = await cookies();
  const existing = await liveUserId(jar.get(COOKIE)?.value);
  if (existing) return existing;

  const id = crypto.randomUUID();
  await prisma.user.create({ data: { id } });
  jar.set(COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: Math.floor(USER_TTL_MS / 1000),
    path: "/",
  });
  return id;
}

/** Reads the user id without creating one (for read-only endpoints). */
export async function peekUserId(): Promise<string | null> {
  scheduleCleanup();
  return liveUserId((await cookies()).get(COOKIE)?.value);
}

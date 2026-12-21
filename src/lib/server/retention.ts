import "server-only";
import { log } from "@/lib/log";
import { prisma } from "./db";

/** How long an anonymous user (and their cookie) lives. Their data is deleted after this. */
export const USER_TTL_DAYS = 30;
export const USER_TTL_MS = USER_TTL_DAYS * 24 * 60 * 60 * 1000;

export function isExpired(createdAt: Date, now = Date.now()): boolean {
  return now - createdAt.getTime() >= USER_TTL_MS;
}

/**
 * Deletes users older than the TTL. Resumes, sessions, questions and answers go with
 * them through the schema's onDelete: Cascade relations.
 */
export async function deleteExpiredUsers(now = Date.now()): Promise<number> {
  const { count } = await prisma.user.deleteMany({ where: { createdAt: { lt: new Date(now - USER_TTL_MS) } } });
  return count;
}

const CLEANUP_EVERY_MS = 60 * 60 * 1000;
let lastCleanup = 0;
let cleaning = false;

/** Runs the cleanup in the background at most once an hour per server process. */
export function scheduleCleanup(): void {
  const now = Date.now();
  if (cleaning || now - lastCleanup < CLEANUP_EVERY_MS) return;
  lastCleanup = now;
  cleaning = true;
  deleteExpiredUsers(now)
    .then((count) => count > 0 && log.info("users.expired_deleted", { count }))
    .catch((err: Error) => log.warn("users.cleanup_failed", { error: err.message }))
    .finally(() => {
      cleaning = false;
    });
}

/** Past interviews kept per user; older ones are deleted when a new one is created or started. */
export const KEEP_SESSIONS = 10;
/** Unfinished setups and unused resumes kept, so a setup in progress is never removed. */
const KEEP_SETUPS = 3;
const KEEP_UNUSED_RESUMES = 3;

/**
 * Keeps only the user's newest KEEP_SESSIONS interviews. Questions and answers go with
 * their session through the cascade. Resumes are deleted only when no session uses them,
 * because deleting a resume would also delete its sessions.
 */
export async function pruneUserSessions(userId: string): Promise<number> {
  const older = (status: { not: string } | string, keep: number) =>
    prisma.session.findMany({ where: { userId, status }, orderBy: { createdAt: "desc" }, skip: keep, select: { id: true } });
  const ids = [...(await older({ not: "SETUP" }, KEEP_SESSIONS)), ...(await older("SETUP", KEEP_SETUPS))].map((s) => s.id);
  if (ids.length > 0) await prisma.session.deleteMany({ where: { id: { in: ids } } });

  const unused = await prisma.resume.findMany({
    where: { userId, sessions: { none: {} } },
    orderBy: { createdAt: "desc" },
    skip: KEEP_UNUSED_RESUMES,
    select: { id: true },
  });
  if (unused.length > 0) await prisma.resume.deleteMany({ where: { id: { in: unused.map((r) => r.id) } } });
  return ids.length;
}

/** Prunes without failing the request that triggered it. */
export async function pruneUserSessionsSafely(userId: string): Promise<void> {
  try {
    const count = await pruneUserSessions(userId);
    if (count > 0) log.info("sessions.pruned", { count });
  } catch (err) {
    log.warn("sessions.prune_failed", { error: (err as Error).message });
  }
}

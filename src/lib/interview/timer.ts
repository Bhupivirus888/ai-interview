/**
 * Pure countdown-timer logic. The timer only accumulates time while "running";
 * the session hook stops it during pauses and while the AI is generating/evaluating.
 */
export interface TimerState {
  accumulatedMs: number;
  runningSince: number | null;
}

export type TimerLevel = "normal" | "warning" | "danger";

export const WARNING_MS = 2 * 60_000;
export const DANGER_MS = 60_000;

export function createTimer(initialElapsedMs = 0): TimerState {
  return { accumulatedMs: Math.max(0, initialElapsedMs), runningSince: null };
}

export function startTimer(state: TimerState, now: number): TimerState {
  return state.runningSince === null ? { ...state, runningSince: now } : state;
}

export function stopTimer(state: TimerState, now: number): TimerState {
  if (state.runningSince === null) return state;
  return { accumulatedMs: state.accumulatedMs + Math.max(0, now - state.runningSince), runningSince: null };
}

export function isRunning(state: TimerState): boolean {
  return state.runningSince !== null;
}

export function elapsedMs(state: TimerState, now: number): number {
  return state.accumulatedMs + (state.runningSince === null ? 0 : Math.max(0, now - state.runningSince));
}

export function totalMs(durationMinutes: number, extraMinutes: number): number {
  return (durationMinutes + extraMinutes) * 60_000;
}

export function remainingMs(state: TimerState, total: number, now: number): number {
  return Math.max(0, total - elapsedMs(state, now));
}

export function timerLevel(remaining: number): TimerLevel {
  if (remaining <= DANGER_MS) return "danger";
  if (remaining <= WARNING_MS) return "warning";
  return "normal";
}

/** mm:ss (or h:mm:ss for an hour or more), rounding up so 0:00 means time is truly up. */
export function formatClock(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const mmss = `${String(m).padStart(h ? 2 : 1, "0")}:${String(s).padStart(2, "0")}`;
  return h ? `${h}:${mmss}` : mmss;
}

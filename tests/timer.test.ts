import { describe, expect, it } from "vitest";
import {
  createTimer, elapsedMs, formatClock, isRunning, remainingMs, startTimer, stopTimer, timerLevel, totalMs,
} from "@/lib/interview/timer";

describe("interview timer", () => {
  it("only accumulates time while running", () => {
    let t = createTimer();
    expect(elapsedMs(t, 1_000)).toBe(0);
    t = startTimer(t, 1_000);
    expect(isRunning(t)).toBe(true);
    expect(elapsedMs(t, 4_000)).toBe(3_000);
    t = stopTimer(t, 4_000);
    // Paused / AI thinking: no time passes.
    expect(elapsedMs(t, 60_000)).toBe(3_000);
    t = startTimer(t, 60_000);
    expect(elapsedMs(t, 62_000)).toBe(5_000);
  });

  it("start and stop are idempotent", () => {
    let t = startTimer(createTimer(), 0);
    t = startTimer(t, 5_000); // must not reset the start
    expect(elapsedMs(t, 10_000)).toBe(10_000);
    t = stopTimer(t, 10_000);
    t = stopTimer(t, 20_000);
    expect(elapsedMs(t, 30_000)).toBe(10_000);
  });

  it("restores elapsed time and counts down from duration + extra minutes", () => {
    const t = createTimer(90_000);
    const total = totalMs(10, 5);
    expect(total).toBe(15 * 60_000);
    expect(remainingMs(t, total, 0)).toBe(15 * 60_000 - 90_000);
  });

  it("never reports negative remaining time", () => {
    const t = startTimer(createTimer(), 0);
    expect(remainingMs(t, 60_000, 120_000)).toBe(0);
  });

  it("extending time increases remaining time", () => {
    const t = startTimer(createTimer(), 0);
    const now = 9 * 60_000;
    expect(remainingMs(t, totalMs(10, 0), now)).toBe(60_000);
    expect(remainingMs(t, totalMs(10, 5), now)).toBe(6 * 60_000);
  });

  it("turns amber at 2 minutes and red at 1 minute", () => {
    expect(timerLevel(5 * 60_000)).toBe("normal");
    expect(timerLevel(120_001)).toBe("normal");
    expect(timerLevel(120_000)).toBe("warning");
    expect(timerLevel(61_000)).toBe("warning");
    expect(timerLevel(60_000)).toBe("danger");
    expect(timerLevel(0)).toBe("danger");
  });

  it("formats mm:ss and h:mm:ss, rounding up", () => {
    expect(formatClock(0)).toBe("0:00");
    expect(formatClock(1)).toBe("0:01");
    expect(formatClock(59_001)).toBe("1:00");
    expect(formatClock(10 * 60_000)).toBe("10:00");
    expect(formatClock(3_600_000 + 65_000)).toBe("1:01:05");
  });
});

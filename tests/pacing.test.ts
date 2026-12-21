import { describe, expect, it } from "vitest";
import { averageSecondsPerQuestion, defaultSecondsPerQuestion, estimateQuestionsLeft, shouldAskAnotherQuestion } from "@/lib/interview/pacing";

describe("question pacing", () => {
  it("matches the target question counts for preset durations", () => {
    const count = (min: number) => Math.round((min * 60) / defaultSecondsPerQuestion(min));
    expect(count(10)).toBeGreaterThanOrEqual(4);
    expect(count(10)).toBeLessThanOrEqual(5);
    expect(count(30)).toBeGreaterThanOrEqual(10);
    expect(count(30)).toBeLessThanOrEqual(12);
    expect(count(60)).toBeGreaterThanOrEqual(18);
    expect(count(60)).toBeLessThanOrEqual(22);
  });
  it("blends observed time with the default for the first answers", () => {
    expect(averageSecondsPerQuestion(0, 0, 10)).toBe(130);
    expect(averageSecondsPerQuestion(60, 1, 10)).toBeGreaterThan(60);
    expect(averageSecondsPerQuestion(600, 6, 10)).toBe(100);
  });
  it("stops asking when too little time remains", () => {
    expect(shouldAskAnotherQuestion(0, 120)).toBe(false);
    expect(shouldAskAnotherQuestion(30, 120)).toBe(false);
    expect(shouldAskAnotherQuestion(60, 120)).toBe(true);
    expect(estimateQuestionsLeft(600, 150)).toBe(4);
    expect(estimateQuestionsLeft(0, 150)).toBe(0);
  });
});

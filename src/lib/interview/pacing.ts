/**
 * Question pacing. Rough targets: 10 min ≈ 4–5 questions, 30 min ≈ 10–12, 60 min ≈ 18–22.
 * The count is never fixed up front: before each question we look at the remaining time
 * and the average time per question so far.
 */
export function defaultSecondsPerQuestion(durationMinutes: number): number {
  if (durationMinutes <= 15) return 130;
  if (durationMinutes <= 40) return 160;
  return 180;
}

export function averageSecondsPerQuestion(elapsedSeconds: number, answeredCount: number, durationMinutes: number): number {
  const fallback = defaultSecondsPerQuestion(durationMinutes);
  if (answeredCount === 0) return fallback;
  const observed = elapsedSeconds / answeredCount;
  // Blend with the default for the first few questions so one outlier doesn't skew pacing.
  const weight = Math.min(1, answeredCount / 3);
  return Math.round(observed * weight + fallback * (1 - weight));
}

export function estimateQuestionsLeft(remainingSeconds: number, avgSecondsPerQuestion: number): number {
  if (remainingSeconds <= 0) return 0;
  return Math.max(1, Math.round(remainingSeconds / Math.max(30, avgSecondsPerQuestion)));
}

/** Whether there is enough time left for another question to be meaningful. */
export function shouldAskAnotherQuestion(remainingSeconds: number, avgSecondsPerQuestion: number): boolean {
  if (remainingSeconds <= 0) return false;
  return remainingSeconds >= Math.max(45, avgSecondsPerQuestion * 0.4);
}

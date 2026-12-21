import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export type ScoreBand = "low" | "mid" | "high";

/** 0–4 red, 5–7 amber, 8–10 green. */
export function scoreBand(score: number): ScoreBand {
  if (score >= 8) return "high";
  if (score >= 5) return "mid";
  return "low";
}

export const SCORE_CLASSES: Record<ScoreBand, string> = {
  low: "bg-score-low/15 text-score-low border-score-low/30",
  mid: "bg-score-mid/15 text-score-mid border-score-mid/30",
  high: "bg-score-high/15 text-score-high border-score-high/30",
};

export function formatMinutes(seconds: number): string {
  const m = Math.round(seconds / 60);
  return m < 1 ? "<1 min" : `${m} min`;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

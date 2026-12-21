"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Difficulty } from "./config";

/** Past practice results kept in this browser; the oldest is dropped when a new one is saved. */
export const KEEP_RESULTS = 10;

export interface PracticeResultEntry {
  id: string;
  topic: string;
  difficulty: Difficulty;
  correct: number;
  total: number;
  seconds: number;
  finishedAt: number;
}

interface HistoryState {
  results: PracticeResultEntry[];
  add: (entry: PracticeResultEntry) => void;
  clear: () => void;
}

export function keepLatest(results: PracticeResultEntry[], entry: PracticeResultEntry): PracticeResultEntry[] {
  return [entry, ...results.filter((r) => r.id !== entry.id)].slice(0, KEEP_RESULTS);
}

export const usePracticeHistory = create<HistoryState>()(
  persist(
    (set) => ({
      results: [],
      add: (entry) => set((s) => ({ results: keepLatest(s.results, entry) })),
      clear: () => set({ results: [] }),
    }),
    // localStorage, so results stay after the tab is closed. Trimmed again on load.
    { name: "plasma-practice-history", merge: (saved, current) => ({ ...current, results: ((saved as Partial<HistoryState>)?.results ?? []).slice(0, KEEP_RESULTS) }) },
  ),
);

"use client";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { PRACTICE_SIZE, type Difficulty } from "./config";
import { usePracticeHistory } from "./history";
import type { Mcq } from "./schemas";
import { scorePractice } from "./score";

export type PracticeStatus = "idle" | "running" | "done";

interface PracticeState {
  status: PracticeStatus;
  topic: string;
  difficulty: Difficulty;
  questions: Mcq[];
  /** Chosen option index by question id. */
  answers: Record<string, number>;
  current: number;
  /** Also identifies the run, so late responses from an old run are ignored. */
  startedAt: number | null;
  finishedAt: number | null;
  start: (topic: string, difficulty: Difficulty) => void;
  addQuestions: (qs: Mcq[]) => void;
  choose: (id: string, option: number) => void;
  go: (index: number) => void;
  finish: () => void;
  restart: () => void;
  reset: () => void;
}

const EMPTY = { questions: [], answers: {}, current: 0, finishedAt: null };

export const usePractice = create<PracticeState>()(
  persist(
    (set, get) => ({
      status: "idle",
      topic: "",
      difficulty: "MEDIUM",
      startedAt: null,
      ...EMPTY,
      start: (topic, difficulty) => set({ ...EMPTY, status: "running", topic: topic.trim(), difficulty, startedAt: Date.now() }),
      addQuestions: (qs) => set((s) => ({ questions: [...s.questions, ...qs].slice(0, PRACTICE_SIZE) })),
      choose: (id, option) => set((s) => (id in s.answers ? s : { answers: { ...s.answers, [id]: option } })),
      go: (index) => set((s) => ({ current: Math.max(0, Math.min(index, PRACTICE_SIZE - 1, s.questions.length)) })),
      finish: () => {
        const s = get();
        if (s.status !== "running") return;
        const finishedAt = Date.now();
        set({ status: "done", finishedAt });
        const score = scorePractice(s.questions, s.answers);
        usePracticeHistory.getState().add({
          id: String(s.startedAt ?? finishedAt),
          topic: s.topic,
          difficulty: s.difficulty,
          correct: score.correct,
          total: score.total,
          seconds: s.startedAt ? Math.round((finishedAt - s.startedAt) / 1000) : 0,
          finishedAt,
        });
      },
      restart: () => set((s) => ({ ...EMPTY, status: "running", startedAt: Date.now(), topic: s.topic, difficulty: s.difficulty })),
      reset: () => set({ ...EMPTY, status: "idle", startedAt: null }),
    }),
    { name: "plasma-practice", storage: createJSONStorage(() => sessionStorage) },
  ),
);

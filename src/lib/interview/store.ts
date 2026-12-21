"use client";
import { create } from "zustand";
import type { AnswerDTO, QuestionDTO, SessionDTO } from "@/lib/types";
import { INITIAL_STATE, transition, type MachineEvent, type MachineState } from "./machine";

export interface InterviewStore {
  machine: MachineState;
  session: SessionDTO | null;
  /** Questions in order, each with its answer once evaluated. */
  questions: QuestionDTO[];
  /** Transcript of an answer saved but not evaluated yet (e.g. evaluation failed). */
  pendingTranscript: string;
  error: { message: string; retry: "question" | "answer" | "end" } | null;
  dispatch: (event: MachineEvent) => void;
  load: (session: SessionDTO) => void;
  addQuestion: (q: QuestionDTO) => void;
  setAnswer: (questionId: string, answer: AnswerDTO) => void;
  setExtraMinutes: (extra: number) => void;
  setPendingTranscript: (t: string) => void;
  setError: (e: InterviewStore["error"]) => void;
  reset: () => void;
}

export const useInterviewStore = create<InterviewStore>()((set) => ({
  machine: INITIAL_STATE,
  session: null,
  questions: [],
  pendingTranscript: "",
  error: null,
  dispatch: (event) => set((s) => ({ machine: transition(s.machine, event) })),
  load: (session) =>
    set({
      session,
      questions: session.questions,
      machine: session.status === "COMPLETED" ? { phase: "COMPLETED", resumeTo: null } : INITIAL_STATE,
      error: null,
      pendingTranscript: session.questions.at(-1)?.answer && !session.questions.at(-1)?.answer?.evaluation ? (session.questions.at(-1)?.answer?.transcript ?? "") : "",
    }),
  addQuestion: (q) => set((s) => (s.questions.some((x) => x.id === q.id) ? s : { questions: [...s.questions, q] })),
  setAnswer: (questionId, answer) =>
    set((s) => ({ questions: s.questions.map((q) => (q.id === questionId ? { ...q, answer } : q)), pendingTranscript: "" })),
  setExtraMinutes: (extraMinutes) => set((s) => (s.session ? { session: { ...s.session, extraMinutes } } : s)),
  setPendingTranscript: (pendingTranscript) => set({ pendingTranscript }),
  setError: (error) => set({ error }),
  reset: () => set({ machine: INITIAL_STATE, session: null, questions: [], error: null, pendingTranscript: "" }),
}));

/** Where to continue after loading a session (fresh start or resume after refresh). */
export function resumePoint(questions: QuestionDTO[]): "GENERATING_QUESTION" | "SPEAKING_QUESTION" | "EVALUATING" {
  const last = questions.at(-1);
  if (!last) return "GENERATING_QUESTION";
  if (!last.answer) return "SPEAKING_QUESTION";
  if (!last.answer.evaluation && !last.answer.skipped) return "EVALUATING";
  return "GENERATING_QUESTION";
}

"use client";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/client/api";
import { BATCH_SIZE, PRACTICE_SIZE } from "./config";
import type { Mcq } from "./schemas";
import { usePractice } from "./store";

/** Batches that add nothing new in a row before we stop asking. */
const MAX_EMPTY_BATCHES = 2;

/**
 * Fetches questions in small batches while a practice runs, so the first ones show
 * quickly and the rest load in the background.
 */
export function usePracticeLoader() {
  const { status, topic, difficulty, questions, startedAt, addQuestions } = usePractice();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const empty = useRef(0);
  const busy = useRef(false);

  const need = status === "running" && questions.length < PRACTICE_SIZE && !error;

  useEffect(() => {
    empty.current = 0;
    setError(null);
  }, [startedAt]);

  useEffect(() => {
    if (!need || loading || busy.current) return;
    busy.current = true;
    setLoading(true);
    const run = startedAt;
    const count = Math.min(BATCH_SIZE, PRACTICE_SIZE - questions.length);
    api<{ questions: Mcq[] }>("/api/practice/questions", {
      method: "POST",
      json: { topic, difficulty, count, avoid: questions.map((q) => q.question.slice(0, 300)) },
      timeoutMs: 100_000,
    })
      .then((res) => {
        if (usePractice.getState().startedAt !== run) return;
        if (res.questions.length === 0 && ++empty.current >= MAX_EMPTY_BATCHES) {
          setError("Couldn't find more new questions on this topic. You can finish with the ones you have.");
          return;
        }
        if (res.questions.length) empty.current = 0;
        addQuestions(res.questions);
      })
      .catch((err: Error) => {
        if (usePractice.getState().startedAt === run) setError(err.message);
      })
      .finally(() => {
        busy.current = false;
        setLoading(false);
      });
  }, [need, loading, questions, topic, difficulty, startedAt, addQuestions]);

  return { loading, error, retry: () => setError(null) };
}

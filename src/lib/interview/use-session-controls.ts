"use client";
import { useCallback, useEffect, useRef } from "react";
import { toast } from "sonner";
import { api } from "@/lib/client/api";
import { resumePoint, useInterviewStore } from "./store";

interface Options {
  sessionId: string;
  remainingMs: number;
  /** True once the interview has started (warnings are not shown before). */
  started: boolean;
  getElapsedSeconds: () => number;
  /** Stop all speech and listening. */
  silence: () => void;
  /** Called after time was added (clears the time-up / overtime state). */
  onExtended: () => void;
}

/** Start / pause / resume / +5 min, and the non-blocking "2 minutes left" prompt. */
export function useSessionControls({ sessionId, remainingMs, started, getElapsedSeconds, silence, onExtended }: Options) {
  const dispatch = useInterviewStore((s) => s.dispatch);
  const warnedRef = useRef(false);

  const start = useCallback(async () => {
    try {
      await api(`/api/session/${sessionId}/start`, { method: "POST" });
      dispatch({ type: "START", at: resumePoint(useInterviewStore.getState().questions) });
    } catch (err) {
      toast.error((err as Error).message);
    }
  }, [dispatch, sessionId]);

  const pause = useCallback(() => {
    if (useInterviewStore.getState().machine.phase === "PAUSED") return;
    dispatch({ type: "PAUSE" });
    silence();
    void api(`/api/session/${sessionId}/pause`, { method: "POST", json: { elapsedSeconds: getElapsedSeconds() } }).catch(() => undefined);
  }, [dispatch, getElapsedSeconds, sessionId, silence]);

  const resume = useCallback(() => {
    dispatch({ type: "RESUME" });
    void api(`/api/session/${sessionId}/resume`, { method: "POST" }).catch(() => undefined);
  }, [dispatch, sessionId]);

  const extend = useCallback(async () => {
    try {
      const { extraMinutes } = await api<{ extraMinutes: number }>(`/api/session/${sessionId}/extend`, { method: "POST", json: { minutes: 5 } });
      useInterviewStore.getState().setExtraMinutes(extraMinutes);
      warnedRef.current = false;
      onExtended();
      toast.success("Added 5 minutes.");
    } catch (err) {
      toast.error((err as Error).message);
    }
  }, [sessionId, onExtended]);

  const end = useCallback(() => dispatch({ type: "END" }), [dispatch]);

  useEffect(() => {
    if (!started) return;
    if (remainingMs > 120_000) warnedRef.current = false;
    else if (remainingMs > 0 && !warnedRef.current) {
      warnedRef.current = true;
      toast("2 minutes left. Want to add 5 more minutes?", { action: { label: "+5 min", onClick: () => void extend() }, duration: 10_000 });
    }
  }, [remainingMs, started, extend]);

  return { start, pause, resume, extend, end };
}

"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { effectivePhase, type Phase } from "./machine";
import { useInterviewStore } from "./store";

export const GRACE_MS = 60_000;

/**
 * Time-up handling. When the countdown hits zero mid-answer, the candidate gets up to
 * GRACE_MS more to finish (counted only while answering, so pauses don't eat it), then
 * the answer is submitted. With no answer started, the interview ends right away.
 */
export function useOvertime(opts: { phase: Phase; hasAnswerText: () => boolean; submit: () => void }) {
  const { phase } = opts;
  const optsRef = useRef(opts);
  useEffect(() => {
    optsRef.current = opts;
  });
  const [overtime, setOvertime] = useState(false);
  const timeUpRef = useRef(false);
  const graceLeftRef = useRef<number | null>(null);

  const onExpire = useCallback(() => {
    timeUpRef.current = true;
    const { machine, dispatch } = useInterviewStore.getState();
    const p = effectivePhase(machine);
    if (p !== "LISTENING" && p !== "SPEAKING_QUESTION") return; // the feedback phase checks isTimeUp()
    if (p === "LISTENING" && !optsRef.current.hasAnswerText()) return dispatch({ type: "END" });
    graceLeftRef.current = GRACE_MS;
    setOvertime(true);
    toast.info("Time's up. Finish your answer: you have up to 60 more seconds.");
  }, []);

  /** Leave overtime (answer submitted) and optionally clear time-up (time was added). */
  const clear = useCallback((timeAdded: boolean) => {
    graceLeftRef.current = null;
    setOvertime(false);
    if (timeAdded) timeUpRef.current = false;
  }, []);

  const isTimeUp = useCallback(() => timeUpRef.current, []);

  useEffect(() => {
    const left = graceLeftRef.current;
    if (!overtime || left === null || (phase !== "LISTENING" && phase !== "SPEAKING_QUESTION")) return;
    const startedAt = Date.now();
    const id = setTimeout(() => optsRef.current.submit(), left);
    return () => {
      clearTimeout(id);
      if (graceLeftRef.current !== null) graceLeftRef.current = Math.max(0, left - (Date.now() - startedAt));
    };
  }, [overtime, phase]);

  return { overtime, onExpire, clear, isTimeUp };
}

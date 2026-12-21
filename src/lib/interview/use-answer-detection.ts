"use client";
import { useCallback, useEffect, useRef, useState } from "react";

export const SILENCE_MS = 4000;
export const COUNTDOWN_MS = 3000;
export const NUDGE_MS = 20_000;
export const MIN_WORDS = 3;

const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

interface Options {
  active: boolean;
  speaking: boolean;
  getTranscript: () => string;
  getLastSpeechAt: () => number;
  markActivity: () => void;
  onSubmit: () => void;
  onNudge: () => void;
}

/**
 * End-of-answer detection for voice mode:
 *  - after ≥ MIN_WORDS words and SILENCE_MS without new speech, start a COUNTDOWN_MS countdown;
 *    new speech or "Keep talking" cancels it, reaching zero submits.
 *  - if nothing at all is said for NUDGE_MS, ask (once) whether to repeat the question.
 */
export function useAnswerDetection(opts: Options) {
  const { active, speaking } = opts;
  const optsRef = useRef(opts);
  const [countdown, setCountdown] = useState<number | null>(null);
  const countdownStartRef = useRef<number | null>(null);
  const activeSinceRef = useRef(0);
  const nudgedRef = useRef(false);

  useEffect(() => {
    optsRef.current = opts;
  });

  const cancelCountdown = useCallback(() => {
    countdownStartRef.current = null;
    setCountdown(null);
  }, []);

  /** Reset per-question state (call when a new question starts). */
  const resetForQuestion = useCallback(() => {
    nudgedRef.current = false;
    cancelCountdown();
  }, [cancelCountdown]);

  const keepTalking = useCallback(() => {
    optsRef.current.markActivity();
    cancelCountdown();
  }, [cancelCountdown]);

  useEffect(() => {
    if (!active || speaking) {
      cancelCountdown();
      return;
    }
    activeSinceRef.current = Date.now();
    const id = setInterval(() => {
      const o = optsRef.current;
      const now = Date.now();
      const words = wordCount(o.getTranscript());
      const last = o.getLastSpeechAt();
      const started = countdownStartRef.current;

      if (started !== null) {
        if (last > started) {
          cancelCountdown();
        } else if (now - started >= COUNTDOWN_MS) {
          cancelCountdown();
          o.onSubmit();
        } else {
          setCountdown(Math.ceil((COUNTDOWN_MS - (now - started)) / 1000));
        }
        return;
      }
      const silentSince = Math.max(last, activeSinceRef.current);
      if (words >= MIN_WORDS && now - silentSince >= SILENCE_MS) {
        countdownStartRef.current = now;
        setCountdown(Math.ceil(COUNTDOWN_MS / 1000));
      } else if (words === 0 && !nudgedRef.current && now - activeSinceRef.current >= NUDGE_MS) {
        nudgedRef.current = true;
        o.onNudge();
      }
    }, 200);
    return () => clearInterval(id);
  }, [active, speaking, cancelCountdown]);

  return { countdown, keepTalking, cancelCountdown, resetForQuestion };
}

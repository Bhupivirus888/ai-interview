"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createTimer, elapsedMs, remainingMs, startTimer, stopTimer, totalMs, type TimerState } from "./timer";

/**
 * Countdown that only runs while `running` is true. Re-renders ~4x per second.
 * Fires `onExpire` once each time remaining time reaches zero (again after an extension).
 */
export function useInterviewTimer(opts: {
  durationMinutes: number;
  extraMinutes: number;
  initialElapsedSeconds: number;
  running: boolean;
  onExpire: () => void;
}) {
  const { durationMinutes, extraMinutes, initialElapsedSeconds, running, onExpire } = opts;
  const stateRef = useRef<TimerState>(createTimer(initialElapsedSeconds * 1000));
  const expiredRef = useRef(false);
  const onExpireRef = useRef(onExpire);
  const [now, setNow] = useState(() => Date.now());
  const total = totalMs(durationMinutes, extraMinutes);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  /** Restore elapsed time from the server (e.g. after a refresh). */
  const hydrate = useCallback((elapsedSeconds: number) => {
    stateRef.current = createTimer(elapsedSeconds * 1000);
    expiredRef.current = false;
    setNow(Date.now());
  }, []);

  useEffect(() => {
    const t = Date.now();
    stateRef.current = running ? startTimer(stateRef.current, t) : stopTimer(stateRef.current, t);
    setNow(t);
  }, [running]);

  // Extending time re-arms expiry.
  useEffect(() => {
    if (remainingMs(stateRef.current, total, Date.now()) > 0) expiredRef.current = false;
  }, [total]);

  useEffect(() => {
    if (!running) return;
    let shownSecond = -1;
    const id = setInterval(() => {
      const t = Date.now();
      // Check expiry every tick, but re-render only when the displayed second changes.
      const second = Math.ceil(remainingMs(stateRef.current, total, t) / 1000);
      if (second !== shownSecond) {
        shownSecond = second;
        setNow(t);
      }
      if (!expiredRef.current && remainingMs(stateRef.current, total, t) <= 0) {
        expiredRef.current = true;
        onExpireRef.current();
      }
    }, 250);
    return () => clearInterval(id);
  }, [running, total]);

  const getElapsedSeconds = useCallback(() => Math.floor(elapsedMs(stateRef.current, Date.now()) / 1000), []);
  const getRemainingMs = useCallback(() => remainingMs(stateRef.current, total, Date.now()), [total]);

  return {
    remainingMs: remainingMs(stateRef.current, total, now),
    getElapsedSeconds,
    getRemainingMs,
    hydrate,
  };
}

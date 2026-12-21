"use client";
import { useRef } from "react";

/** Runs an async task at most once at a time per key; repeat calls while it runs are ignored. */
export function useOnce() {
  const inFlight = useRef(new Set<string>());
  return async (key: string, fn: () => Promise<void>) => {
    if (inFlight.current.has(key)) return;
    inFlight.current.add(key);
    try {
      await fn();
    } finally {
      inFlight.current.delete(key);
    }
  };
}

/**
 * Holds one early request, keyed by an index (e.g. the next question started while
 * feedback is shown). `take` hands it over once, or null if none matches.
 */
export function usePrefetch<T>() {
  const slot = useRef<{ index: number; promise: Promise<T> } | null>(null);
  return {
    has: (index: number) => slot.current?.index === index,
    start(index: number, request: () => Promise<T>) {
      const promise = request();
      promise.catch(() => {}); // the caller of take() handles a failure
      slot.current = { index, promise };
    },
    take(index: number): Promise<T> | null {
      const hit = slot.current?.index === index ? slot.current.promise : null;
      slot.current = null;
      return hit;
    },
  };
}

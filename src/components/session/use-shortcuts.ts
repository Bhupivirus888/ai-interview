"use client";
import { useEffect, useRef } from "react";

type Handlers = Partial<Record<"space" | "p" | "r", () => void>>;

/** Desktop shortcuts, ignored while typing in a field or when a dialog is open. */
export function useShortcuts(handlers: Handlers, enabled: boolean) {
  const ref = useRef(handlers);
  useEffect(() => {
    ref.current = handlers;
  });
  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const t = e.target as HTMLElement | null;
      // Let focused controls keep their native keyboard behaviour (accessibility).
      if (t && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT", "BUTTON", "A", "SUMMARY"].includes(t.tagName))) return;
      if (document.querySelector("[role=dialog]")) return;
      const key = e.code === "Space" ? "space" : e.key.toLowerCase();
      const fn = ref.current[key as keyof Handlers];
      if (fn) {
        e.preventDefault();
        fn();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enabled]);
}

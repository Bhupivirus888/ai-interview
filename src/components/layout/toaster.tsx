"use client";
import { useTheme } from "next-themes";
import { Toaster as Sonner } from "sonner";

/** Toasts that follow the app's light/dark theme. */
export function Toaster() {
  const { resolvedTheme } = useTheme();
  return (
    <Sonner
      theme={resolvedTheme === "light" ? "light" : "dark"}
      position="top-center"
      closeButton
      toastOptions={{ classNames: { toast: "!font-mono !text-sm !border-border !bg-popover !text-popover-foreground" } }}
    />
  );
}

"use client";
import { Skeleton } from "@/components/ui/skeleton";
import { useMounted } from "@/hooks/use-mounted";
import { usePractice } from "../store";
import { PracticeResult } from "./practice-result";
import { PracticeRunner } from "./practice-runner";
import { PracticeStart } from "./practice-start";

/** Entry point of the practice feature: start → questions → result. */
export function PracticeApp() {
  const mounted = useMounted();
  const status = usePractice((s) => s.status);
  if (!mounted) return <Skeleton className="h-72 w-full" />;
  if (status === "running") return <PracticeRunner />;
  if (status === "done") return <PracticeResult />;
  return <PracticeStart />;
}

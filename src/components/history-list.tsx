"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, ChevronRight, History } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ScoreBadge } from "@/components/session/score-badge";
import { api } from "@/lib/client/api";
import { INTERVIEW_TYPE_LABELS, LANGUAGE_LABELS, LEVEL_LABELS } from "@/lib/schemas/enums";
import type { HistoryItemDTO } from "@/lib/types";
import { formatDate, formatMinutes } from "@/lib/utils";

const STATUS_LABEL: Record<HistoryItemDTO["status"], string> = {
  SETUP: "Not started",
  LIVE: "In progress",
  PAUSED: "Paused",
  COMPLETED: "Completed",
  ABANDONED: "Abandoned",
};

export function HistoryList() {
  const [items, setItems] = useState<HistoryItemDTO[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<{ sessions: HistoryItemDTO[] }>("/api/history")
      .then((r) => setItems(r.sessions))
      .catch((err: Error) => setError(err.message));
  }, []);

  if (error) {
    return (
      <p role="alert" className="flex items-center gap-2 text-destructive">
        <AlertCircle className="size-4" /> {error}
      </p>
    );
  }
  if (!items) {
    return (
      <div className="space-y-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-20 w-full" />
        ))}
      </div>
    );
  }
  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-dashed py-16 text-center">
        <History className="mx-auto mb-3 size-8 text-muted-foreground" />
        <p className="font-medium">No interviews yet</p>
        <p className="mb-5 text-sm text-muted-foreground">Your past sessions will appear here.</p>
        <Button asChild>
          <Link href="/setup">Start your first interview</Link>
        </Button>
      </div>
    );
  }

  return (
    <ul className="space-y-3">
      {items.map((s) => {
        const done = s.status === "COMPLETED";
        const href = done ? `/report/${s.id}` : `/session/${s.id}`;
        return (
          <li key={s.id}>
            <Link
              href={href}
              className="flex items-center gap-4 rounded-xl border bg-card p-4 transition-colors hover:bg-accent/50 focus-visible:outline-2 focus-visible:outline-ring"
            >
              <div className="w-14 shrink-0 text-center">
                {s.overallScore !== null && done ? <ScoreBadge score={s.overallScore} /> : <span className="text-xs text-muted-foreground">-</span>}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{s.role}</p>
                <p className="text-xs text-muted-foreground">
                  {formatDate(s.createdAt)} / {LEVEL_LABELS[s.level]} / {INTERVIEW_TYPE_LABELS[s.interviewType]} / {LANGUAGE_LABELS[s.language]}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatMinutes(s.elapsedSeconds)} used of {s.durationMinutes + s.extraMinutes} min, {s.questionCount} question(s)
                </p>
              </div>
              <Badge variant={done ? "secondary" : "outline"} className="hidden sm:inline-flex">
                {done ? "View report" : `${STATUS_LABEL[s.status]}, resume`}
              </Badge>
              <ChevronRight className="size-4 text-muted-foreground" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

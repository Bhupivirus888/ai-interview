"use client";
import { useState } from "react";
import Link from "next/link";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useSessionMachine } from "@/lib/interview/use-session-machine";
import { BottomBar } from "./bottom-bar";
import { ChatList } from "./chat-list";
import { EndDialog } from "./end-dialog";
import { StartPanel } from "./start-panel";
import { TopBar } from "./top-bar";
import { useShortcuts } from "./use-shortcuts";

export function SessionView({ sessionId }: { sessionId: string }) {
  const m = useSessionMachine(sessionId);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const { phase, resumeTo } = m.machine;
  const paused = phase === "PAUSED";
  const active = phase !== "IDLE" && phase !== "ENDING" && phase !== "COMPLETED";
  const answering = phase === "LISTENING" || phase === "SPEAKING_QUESTION";

  useShortcuts(
    {
      space: () => phase === "LISTENING" && m.inputMode === "voice" && m.actions.submit(),
      p: () => (paused ? m.actions.resume() : m.actions.pause()),
      r: () => void m.actions.repeatQuestion(),
    },
    active,
  );

  if (m.loadError) {
    return (
      <main className="mx-auto max-w-md px-4 py-20 text-center">
        <AlertCircle className="mx-auto mb-3 size-8 text-destructive" />
        <p className="font-medium">{m.loadError}</p>
        <Button asChild className="mt-6">
          <Link href="/setup">Start a new interview</Link>
        </Button>
      </main>
    );
  }

  if (!m.session) {
    return (
      <main className="mx-auto max-w-4xl space-y-4 px-4 py-10">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-24 w-3/4" />
        <Skeleton className="ml-auto h-16 w-2/3" />
      </main>
    );
  }

  if (phase === "IDLE") return <StartPanel session={m.session} inputMode={m.inputMode} onStart={() => void m.actions.start()} />;

  const answered = m.questions.filter((q) => q.answer?.evaluation || q.answer?.skipped).length;

  return (
    <main className="flex h-[calc(100dvh-3.5rem)] flex-col">
      <TopBar
        role={m.session.role}
        language={m.session.language}
        remainingMs={m.remainingMs}
        questionNumber={m.questions.length}
        paused={paused}
        canPause={active}
        canSkip={answering || (paused && (resumeTo === "LISTENING" || resumeTo === "SPEAKING_QUESTION"))}
        overtime={m.overtime}
        onPauseToggle={paused ? m.actions.resume : m.actions.pause}
        onExtend={() => void m.actions.extend()}
        onSkip={() => {
          if (paused) m.actions.resume();
          m.actions.skip();
        }}
        onEnd={() => setConfirmEnd(true)}
      />

      <div className="relative flex-1 overflow-y-auto">
        <ChatList m={m} />
        {paused && (
          <div className="absolute inset-0 grid place-items-center bg-background/85 backdrop-blur-sm">
            <div className="text-center">
              <p className="font-mono text-lg">Interview paused</p>
              <p className="mb-4 text-sm text-muted-foreground">The timer is stopped. Press P or resume when ready.</p>
              <Button className="font-mono" onClick={m.actions.resume}>resume</Button>
            </div>
          </div>
        )}
      </div>

      <BottomBar m={m} />
      <EndDialog
        open={confirmEnd}
        onOpenChange={setConfirmEnd}
        answered={answered}
        onConfirm={() => {
          setConfirmEnd(false);
          m.actions.end();
        }}
      />
    </main>
  );
}

"use client";
import Link from "next/link";
import { Keyboard, Mic, RotateCcw, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { SessionMachine } from "@/lib/interview/use-session-machine";
import { usePreferences } from "@/stores/preferences";
import { StatusIndicator } from "./status-indicator";

export function BottomBar({ m }: { m: SessionMachine }) {
  const setInputMode = usePreferences((s) => s.setInputMode);
  const phase = m.machine.phase;
  const answering = phase === "LISTENING";
  const canSubmit = answering && (m.inputMode === "voice" || m.textDraft.trim().length > 0);

  return (
    <div className="border-t bg-background">
      <div className="mx-auto max-w-6xl space-y-3 px-3 py-3 sm:px-6">
        {m.countdown !== null && (
          <div role="status" className="flex items-center justify-between gap-3 rounded-md border border-primary/40 bg-primary/10 px-3 py-2 font-mono text-sm">
            <span>
              submitting in <strong className="tabular-nums text-primary">{m.countdown}</strong>…
            </span>
            <Button size="sm" variant="outline" className="font-mono" onClick={m.keepTalking}>
              keep talking
            </Button>
          </div>
        )}

        {m.inputMode === "text" && answering && (
          <div className="flex items-start gap-2 rounded-md border bg-card p-2 focus-within:outline-2 focus-within:outline-ring">
            <span className="select-none whitespace-nowrap pl-1 pt-1.5 font-mono text-sm text-primary" aria-hidden>
              you ›
            </span>
            <Textarea
              autoFocus
              value={m.textDraft}
              onChange={(e) => m.setTextDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && canSubmit) {
                  e.preventDefault();
                  m.actions.submit();
                }
              }}
              placeholder="type your answer (ctrl + enter to send)"
              aria-label="Your answer"
              className="max-h-48 min-h-16 border-0 bg-transparent p-1 shadow-none focus-visible:outline-none"
            />
            <Button size="icon" className="self-end" onClick={m.actions.submit} disabled={!canSubmit} aria-label="Send answer">
              <Send />
            </Button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <StatusIndicator phase={phase} inputMode={m.inputMode} speaking={m.speech.speaking} listening={m.speech.listening} />
          {phase === "COMPLETED" && m.session && (
            <Button asChild size="sm" className="font-mono">
              <Link href={`/report/${m.session.id}`}>open report</Link>
            </Button>
          )}
          <div className="flex flex-wrap items-center gap-1 font-mono">
            {m.speech.support.stt && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setInputMode(m.inputMode === "voice" ? "text" : "voice")}
                aria-label={m.inputMode === "voice" ? "Switch to text mode" : "Switch to voice mode"}
              >
                {m.inputMode === "voice" ? <Keyboard /> : <Mic />}
                {m.inputMode === "voice" ? "type" : "voice"}
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={() => void m.actions.repeatQuestion()} disabled={!answering || !m.readAloud} aria-keyshortcuts="R" title="Repeat question (R)">
              <RotateCcw /> repeat
            </Button>
            {m.inputMode === "voice" && (
              <Button onClick={m.actions.submit} disabled={!canSubmit} aria-keyshortcuts="Space" className="ml-1">
                I&apos;m done answering
                <kbd className="rounded border border-primary-foreground/30 px-1.5 text-[11px] font-normal opacity-80">space</kbd>
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

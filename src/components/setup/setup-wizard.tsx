"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Loader2, LogOut, Play } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useMounted } from "@/hooks/use-mounted";
import { api } from "@/lib/client/api";
import { MAX_DURATION, MIN_DURATION } from "@/lib/schemas/enums";
import { cn } from "@/lib/utils";
import { durationMinutes, useSetup } from "@/stores/setup";
import { MicCheckStep } from "./mic-check-step";
import { ResumeStep } from "./resume-step";
import { SettingsStep } from "./settings-step";

const STEPS = ["Resume", "Settings", "Mic check"] as const;

function Stepper({ current }: { current: number }) {
  return (
    <ol className="mb-6 flex items-center gap-3 font-mono text-xs" aria-label="Setup progress">
      {STEPS.map((label, i) => (
        <li key={label} className="flex flex-1 items-center gap-2 last:flex-none" aria-current={i === current ? "step" : undefined}>
          <span
            className={cn(
              "grid size-6 shrink-0 place-items-center rounded-full border",
              i < current
                ? "border-primary bg-primary text-primary-foreground"
                : i === current
                  ? "border-primary text-primary shadow-[0_0_14px_-2px_var(--primary)]"
                  : "border-border text-muted-foreground",
            )}
          >
            {i < current ? <Check className="size-3.5" strokeWidth={3} /> : i + 1}
          </span>
          <span className={cn("whitespace-nowrap", i === current ? "text-foreground" : "hidden text-muted-foreground sm:inline")}>{label}</span>
          {i < STEPS.length - 1 && <span className={cn("h-px flex-1", i < current ? "bg-primary/60" : "bg-border")} />}
        </li>
      ))}
    </ol>
  );
}

export function SetupWizard() {
  const mounted = useMounted();
  const router = useRouter();
  const s = useSetup();
  const [busy, setBusy] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);

  if (!mounted) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const minutes = durationMinutes(s.settings);
  const settingsValid = Number.isInteger(minutes) && minutes >= MIN_DURATION && minutes <= MAX_DURATION;

  const next = async () => {
    if (s.step === 0) {
      if (!s.resume || !s.profile) return toast.error("Upload your resume first.");
      s.setStep(1);
    } else if (s.step === 1) {
      if (!settingsValid) return toast.error("Pick a duration between 5 and 120 minutes.");
      s.setStep(2);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  /** Leaves setup: forgets the wizard and removes the uploaded resume from the server. */
  const exit = async () => {
    if (s.resume && !confirmExit) return setConfirmExit(true);
    setBusy(true);
    if (s.resume) await api(`/api/resume/${s.resume.id}`, { method: "DELETE" }).catch(() => undefined);
    s.reset();
    router.push("/");
  };

  const start = async () => {
    if (!s.resume) return;
    setBusy(true);
    try {
      const { id } = await api<{ id: string }>("/api/session", {
        method: "POST",
        json: {
          resumeId: s.resume.id,
          level: s.settings.level,
          language: s.settings.language,
          durationMinutes: minutes,
          jobDescription: s.jobDescription.trim() || null,
        },
      });
      router.push(`/session/${id}`);
    } catch (err) {
      toast.error((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <div>
      <Stepper current={s.step} />
      {s.step === 0 && <ResumeStep />}
      {s.step === 1 && <SettingsStep />}
      {s.step === 2 && <MicCheckStep />}

      <div className="sticky bottom-0 mt-6 flex items-center justify-between gap-3 border-t border-border/60 bg-background/60 py-4 backdrop-blur-md">
        {s.step === 0 ? (
          <Button
            variant="ghost"
            className="border border-score-low/30 bg-score-low/10 font-mono text-score-low hover:bg-score-low/20 hover:text-score-low"
            disabled={busy}
            onClick={() => void exit()}
            onBlur={() => setConfirmExit(false)}
          >
            <LogOut className="rotate-180" /> {confirmExit ? "Exit and remove resume?" : "Exit"}
          </Button>
        ) : (
          <Button variant="ghost" className="font-mono" disabled={busy} onClick={() => s.setStep((s.step - 1) as 0 | 1)}>
            <ArrowLeft /> Back
          </Button>
        )}
        {s.step < 2 ? (
          <Button className="font-mono" onClick={() => void next()} disabled={busy || (s.step === 0 && !s.profile)}>
            {busy ? <Loader2 className="animate-spin" /> : null} Next <ArrowRight />
          </Button>
        ) : (
          <Button size="lg" className="font-mono shadow-[0_0_30px_-8px_var(--primary)]" onClick={() => void start()} disabled={busy}>
            {busy ? <Loader2 className="animate-spin" /> : <Play />} Start interview
          </Button>
        )}
      </div>
    </div>
  );
}

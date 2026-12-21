"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Download, Loader2, Plus, RefreshCw, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api } from "@/lib/client/api";
import { INTERVIEW_TYPE_LABELS, LANGUAGE_LABELS, LEVEL_LABELS } from "@/lib/schemas/enums";
import type { Profile } from "@/lib/schemas/profile";
import type { SessionDTO } from "@/lib/types";
import { useSetup } from "@/stores/setup";
import { FullReport } from "./full-report";
import { SimpleReport } from "./simple-report";

type State = { kind: "loading" } | { kind: "generating" } | { kind: "error"; message: string } | { kind: "ready"; session: SessionDTO };

export function ReportView({ sessionId }: { sessionId: string }) {
  const router = useRouter();
  const [state, setState] = useState<State>({ kind: "loading" });
  const [tab, setTab] = useState("simple");

  const generate = useCallback(async () => {
    setState({ kind: "generating" });
    try {
      const s = await api<SessionDTO>(`/api/session/${sessionId}/end`, { method: "POST", json: {}, timeoutMs: 150_000 });
      setState({ kind: "ready", session: s });
    } catch (err) {
      setState({ kind: "error", message: (err as Error).message });
    }
  }, [sessionId]);

  useEffect(() => {
    api<SessionDTO>(`/api/session/${sessionId}`)
      .then((s) => {
        if (s.report) setState({ kind: "ready", session: s });
        else if (s.status === "LIVE" || s.status === "PAUSED" || s.status === "SETUP") router.replace(`/session/${s.id}`);
        else void generate();
      })
      .catch((err: Error) => setState({ kind: "error", message: err.message }));
  }, [sessionId, generate, router]);

  // Expand every collapsible section so the printout is complete.
  useEffect(() => {
    const open = () => document.querySelectorAll("details").forEach((d) => d.setAttribute("open", ""));
    window.addEventListener("beforeprint", open);
    return () => window.removeEventListener("beforeprint", open);
  }, []);

  const download = () => {
    setTab("full");
    setTimeout(() => window.print(), 300);
  };

  const practiceAgain = async (s: SessionDTO) => {
    try {
      const r = await api<{ id: string; fileName: string; profile: Profile }>(`/api/resume/${s.resumeId}`);
      const setup = useSetup.getState();
      setup.reset();
      setup.setResume({ id: r.id, fileName: r.fileName }, r.profile);
      setup.setJobDescription(s.jobDescription ?? "");
      setup.updateSettings({
        level: s.level,
        language: s.language,
        ...([10, 30, 60].includes(s.durationMinutes)
          ? { durationPreset: s.durationMinutes as 10 | 30 | 60 }
          : { durationPreset: "custom" as const, customMinutes: s.durationMinutes }),
      });
      setup.setStep(1);
      router.push("/setup");
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  if (state.kind === "loading") {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-48 w-full" />
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      </div>
    );
  }
  if (state.kind === "generating") {
    return (
      <div className="py-20 text-center" role="status">
        <Loader2 className="mx-auto mb-4 size-8 animate-spin text-primary" />
        <p className="font-medium">Preparing your report…</p>
        <p className="text-sm text-muted-foreground">This can take up to a minute.</p>
      </div>
    );
  }
  if (state.kind === "error") {
    return (
      <div role="alert" className="py-20 text-center">
        <AlertCircle className="mx-auto mb-3 size-8 text-destructive" />
        <p className="font-medium">{state.message}</p>
        <div className="mt-6 flex justify-center gap-3">
          <Button onClick={() => void generate()}>
            <RefreshCw /> Try again
          </Button>
          <Button variant="outline" asChild>
            <Link href="/history">My sessions</Link>
          </Button>
        </div>
      </div>
    );
  }

  const { session } = state;
  const report = session.report!;
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Interview report</h1>
          <p className="font-mono text-sm text-muted-foreground">
            {session.role} / {LEVEL_LABELS[session.level]} / {INTERVIEW_TYPE_LABELS[session.interviewType]} / {LANGUAGE_LABELS[session.language]}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <Button variant="outline" onClick={download}>
            <Download /> Download PDF
          </Button>
          <Button variant="outline" onClick={() => void practiceAgain(session)}>
            <RotateCcw /> Practice again with the same resume
          </Button>
          <Button asChild>
            <Link href="/setup" onClick={() => useSetup.getState().reset()}>
              <Plus /> Start new interview
            </Link>
          </Button>
        </div>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="print:hidden">
          <TabsTrigger value="simple">Simple</TabsTrigger>
          <TabsTrigger value="full">Full</TabsTrigger>
        </TabsList>
        <TabsContent value="simple">
          <SimpleReport session={session} report={report} />
        </TabsContent>
        <TabsContent value="full">
          <FullReport session={session} report={report} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

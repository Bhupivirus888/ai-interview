"use client";
import { FileText, ShieldCheck } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useSetup } from "@/stores/setup";
import { ResumeDropzone } from "./resume-dropzone";
import { ResumeResult } from "./resume-result";

export function ResumeStep() {
  const { resume, profile, jobDescription, setResume, setJobDescription } = useSetup();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Your resume</CardTitle>
        <CardDescription>We use it to ask about your real skills and projects.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {resume && (
          <p className="flex items-center gap-2 font-mono text-sm">
            <FileText className="size-4 text-primary" />
            {resume.fileName}
          </p>
        )}
        <ResumeDropzone compact={!!resume} onUploaded={(r) => setResume({ id: r.id, fileName: r.fileName }, r.profile)} />

        {profile && <ResumeResult profile={profile} />}

        <details className="group rounded-md border border-border/70 bg-background/30" open={jobDescription.length > 0}>
          <summary className="cursor-pointer list-none px-3 py-2 font-mono text-sm text-muted-foreground hover:text-foreground">
            <span className="text-primary group-open:hidden">+</span>
            <span className="hidden text-primary group-open:inline">−</span> job description{" "}
            <span className="text-xs">(optional)</span>
          </summary>
          <div className="px-3 pb-3">
            <Label htmlFor="jd" className="sr-only">
              Job description
            </Label>
            <Textarea
              id="jd"
              value={jobDescription}
              maxLength={8000}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste it to get questions that match the job."
              className="min-h-28 bg-background/40"
            />
          </div>
        </details>

        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="size-4" /> Your resume is used only to generate your interview.
        </p>
      </CardContent>
    </Card>
  );
}

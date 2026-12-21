import type { Metadata } from "next";
import { Backdrop } from "@/components/layout/backdrop";
import { SetupWizard } from "@/components/setup/setup-wizard";

export const metadata: Metadata = { title: "Set up your interview | plasma" };

export default function SetupPage() {
  return (
    <main className="relative isolate">
      <Backdrop />
      <div className="mx-auto max-w-3xl px-4 py-10 sm:py-14">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Set up your interview</h1>
        <p className="mt-2 mb-8 text-muted-foreground">Add your resume, pick your settings and check your mic.</p>
        <SetupWizard />
      </div>
    </main>
  );
}

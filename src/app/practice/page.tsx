import type { Metadata } from "next";
import { PracticeApp } from "@/features/practice";
import { Backdrop } from "@/components/layout/backdrop";

export const metadata: Metadata = { title: "Practice MCQs | plasma" };

export default function PracticePage() {
  return (
    <main className="relative isolate">
      <Backdrop />
      <div className="mx-auto max-w-3xl px-4 py-10 sm:py-14">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Practice MCQs</h1>
        <p className="mt-2 mb-8 text-muted-foreground">Pick any topic. See if you got it right after every question.</p>
        <PracticeApp />
      </div>
    </main>
  );
}

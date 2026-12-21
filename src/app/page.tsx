import Link from "next/link";
import { LanguageSection } from "@/components/landing/language-section";
import { PracticePromo } from "@/components/landing/practice-promo";
import { SessionPreview } from "@/components/landing/session-preview";
import { Backdrop } from "@/components/layout/backdrop";
import { Button } from "@/components/ui/button";

const STEPS = [
  { title: "Upload your resume", text: "Questions adapt to your actual stack, role and recent projects." },
  { title: "Answer out loud", text: "Speak naturally in English, Hindi or Hinglish for 10 min to 2 hours." },
  { title: "Get reviewed", text: "Receive a score and diff-style suggestions after every answer." },
];

export default function LandingPage() {
  return (
    <main className="relative isolate">
      <Backdrop />
      <div className="mx-auto max-w-6xl px-4 pt-16 sm:pt-24">
        <section className="grid items-center gap-12 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Practise your next interview out loud.</h1>
            <p className="mt-5 max-w-xl text-lg text-muted-foreground">
              Voice interview built from your resume. Practise in English, Hindi or Hinglish for 10 min to 2 hours, with
              feedback after every answer.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="font-mono shadow-[0_0_30px_-8px_var(--primary)]">
                <Link href="/setup">start interview</Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="bg-card/40 font-mono backdrop-blur">
                <Link href="/history">past sessions</Link>
              </Button>
            </div>
          </div>
          <SessionPreview />
        </section>

        <ol className="mt-20 grid gap-8 border-t border-border/60 pt-10 sm:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <h2 className="font-medium">
                <span className="mr-2 font-mono text-sm text-primary">{i + 1}.</span>
                {s.title}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
            </li>
          ))}
        </ol>

        <LanguageSection />

        {/* Practice MCQs feature (src/features/practice): remove this promo with it. */}
        <PracticePromo />
      </div>
    </main>
  );
}

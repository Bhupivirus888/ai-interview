"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PlasmaMark } from "@/components/brand/plasma-logo";

const LINKS = [
  { href: "/setup", label: "new interview" },
  // Practice MCQs feature (src/features/practice): remove this link with it.
  { href: "/practice", label: "practice" },
  { href: "/history", label: "history" },
];

/** Site footer. Hidden on the live session screen, which fills the viewport. */
export function SiteFooter() {
  const pathname = usePathname();
  if (pathname.startsWith("/session/")) return null;

  return (
    <footer className="mt-16 border-t border-border/60 print:hidden">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-[1fr_auto] sm:items-start">
        <div>
          <Link href="/" className="inline-flex items-center gap-2 rounded-md">
            <PlasmaMark className="size-7" still />
            <span className="font-mono font-semibold">
              <span className="text-primary">P</span>lasma
            </span>
          </Link>
          <p className="mt-2 max-w-sm text-sm text-muted-foreground">Voice mock interviews built from your resume, with feedback after every answer.</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 font-mono text-sm">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="text-muted-foreground hover:text-foreground">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex flex-col gap-2 border-t border-border/60 pt-6 font-mono text-xs text-muted-foreground sm:col-span-2 sm:flex-row sm:justify-between">
          <p>voice mode needs Chrome or Edge. your resume is used only to generate your interview.</p>
          <p>© {new Date().getFullYear()} Plasma</p>
        </div>
      </div>
    </footer>
  );
}

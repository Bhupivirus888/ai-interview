import Link from "next/link";
import { PlasmaLogo } from "@/components/brand/plasma-logo";
import { ThemeToggle } from "./theme-toggle";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/60 backdrop-blur-md print:hidden">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
        <Link href="/" aria-label="plasma home" className="rounded-md">
          <PlasmaLogo />
        </Link>
        <nav className="flex items-center gap-0.5 font-mono text-sm sm:gap-1">
          {/* Practice MCQs feature (src/features/practice): remove this link with it. */}
          <Link
            href="/practice"
            className="mr-1 rounded-md bg-ok px-2.5 py-1.5 font-semibold text-background shadow-[0_0_18px_-6px_var(--ok)] transition-opacity hover:opacity-90 sm:mr-2 sm:px-3"
          >
            practice
          </Link>
          <Link href="/setup" className="rounded-md px-2 py-1.5 sm:px-3 text-muted-foreground hover:bg-accent hover:text-foreground">
            new
          </Link>
          <Link href="/history" className="rounded-md px-2 py-1.5 sm:px-3 text-muted-foreground hover:bg-accent hover:text-foreground">
            history
          </Link>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}

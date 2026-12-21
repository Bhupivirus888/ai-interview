import { cn } from "@/lib/utils";

/** Plasma mark: a charged core with two orbiting arcs. */
/** `still` drops the orbit and pulse animation (used for chat avatars when idle). */
export function PlasmaMark({ className, still }: { className?: string; still?: boolean }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-9", className)} aria-hidden>
      <defs>
        <linearGradient id="plasma-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: "var(--primary)" }} />
          <stop offset="1" style={{ stopColor: "var(--add)" }} />
        </linearGradient>
        <radialGradient id="plasma-core">
          <stop offset="0" style={{ stopColor: "var(--primary)" }} />
          <stop offset="1" style={{ stopColor: "var(--primary)", stopOpacity: 0 }} />
        </radialGradient>
      </defs>
      <circle cx="16" cy="16" r="9" fill="url(#plasma-core)" opacity="0.35" className={still ? undefined : "plasma-pulse"} />
      <g className={still ? undefined : "plasma-orbit"} fill="none" stroke="url(#plasma-g)" strokeWidth="1.6" strokeLinecap="round">
        <ellipse cx="16" cy="16" rx="13" ry="5" transform="rotate(-35 16 16)" />
        <ellipse cx="16" cy="16" rx="13" ry="5" transform="rotate(35 16 16)" opacity="0.55" />
      </g>
      <circle cx="16" cy="16" r="3.6" fill="url(#plasma-g)" />
    </svg>
  );
}

export function PlasmaLogo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <PlasmaMark />
      <span className="font-mono text-lg font-semibold leading-none tracking-tight">
        <span className="text-2xl text-primary">P</span>lasma<span className="logo-cursor text-primary">_</span>
      </span>
    </span>
  );
}

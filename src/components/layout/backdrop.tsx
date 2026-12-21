/** Dot grid with two slow drifting glows, shared by the landing and setup pages. */
export function Backdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden>
      <div className="bg-dots absolute inset-0" />
      <div className="glow -left-32 top-10 size-[28rem] bg-primary/20" />
      <div className="glow right-[-8rem] top-48 size-[30rem] bg-add/15" style={{ animationDelay: "-10s" }} />
    </div>
  );
}

import { cn } from "@/lib/utils";
import { CodeWindow } from "./code-window";

/** Renders `inline code` inside plain text. */
export function InlineText({ text }: { text: string }) {
  return (
    <>
      {text.split(/`([^`]+)`/g).map((part, i) =>
        i % 2 ? (
          <code key={i} className="rounded bg-muted px-1 py-0.5 font-mono text-[0.9em]">
            {part}
          </code>
        ) : (
          part
        ),
      )}
    </>
  );
}

/** Plain text with ```lang fenced code blocks``` (shown in a code window) and `inline code`. */
export function RichText({ text, className }: { text: string; className?: string }) {
  // split() with two groups yields: text, lang, code, text, lang, code, …, text
  const parts = text.split(/```([\w+#.-]*)[ \t]*\n?([\s\S]*?)```/g);
  const nodes: React.ReactNode[] = [];
  for (let i = 0; i < parts.length; i += 3) {
    const prose = parts[i].trim();
    if (prose)
      nodes.push(
        <p key={`t${i}`} className="whitespace-pre-wrap">
          <InlineText text={prose} />
        </p>,
      );
    if (i + 2 < parts.length) nodes.push(<CodeWindow key={`c${i}`} lang={parts[i + 1]} code={parts[i + 2].replace(/\n+$/, "")} />);
  }
  return <div className={cn("space-y-3", className)}>{nodes}</div>;
}

"use client";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { fileNameFor, toLines, tokenize, type TokenKind } from "../highlight";

/** Editor colours, the same in light and dark mode (editors stay dark). */
const COLOR: Record<TokenKind, string> = {
  comment: "text-[#6b7f92] italic",
  string: "text-[#9fe0a8]",
  number: "text-[#ff8f7f]",
  keyword: "text-[#f2b84b]",
  literal: "text-[#ff7a6b]",
  function: "text-[#4fd1b5]",
  type: "text-[#f5c46b]",
  plain: "",
};

/** A code snippet in an editor-style window: title bar, language, copy, line numbers. */
export function CodeWindow({ code, lang }: { code: string; lang: string }) {
  const [copied, setCopied] = useState(false);
  const lines = toLines(tokenize(code, lang));
  const digits = String(lines.length).length;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard can be blocked (e.g. insecure origin); nothing to do.
    }
  };

  return (
    <figure className="overflow-hidden rounded-2xl border border-[#2a4259] font-normal bg-[#0b1118] text-[#d7e2ea] shadow-[0_8px_30px_-12px_rgba(0,0,0,0.6)]">
      <figcaption className="flex items-center gap-3 border-b border-[#2a4259] bg-[#1b2836] px-4 py-2.5">
        <span className="flex gap-1.5" aria-hidden>
          <span className="size-2.5 rounded-full bg-[#ff7a6b]" />
          <span className="size-2.5 rounded-full bg-[#f2b84b]" />
          <span className="size-2.5 rounded-full bg-[#4fd1b5]" />
        </span>
        <span className="truncate font-mono text-xs text-[#9fb2c4]">{fileNameFor(lang)}</span>
        <span className="ml-auto flex items-center gap-1.5 font-mono text-[11px]">
          {lang && <span className="rounded-md border border-[#2f4a63] bg-[#0f1a24] px-2 py-0.5 text-[#9fb2c4]">{lang.toLowerCase()}</span>}
          <button
            type="button"
            onClick={() => void copy()}
            className="rounded-md border border-[#2f4a63] bg-[#0f1a24] px-2 py-0.5 text-[#9fb2c4] hover:border-[#f2b84b]/60 hover:text-[#d7e2ea]"
          >
            {copied ? "copied" : "copy"}
          </button>
        </span>
      </figcaption>
      <pre className="overflow-x-auto py-3 font-mono text-[13px] leading-6">
        <code className="grid min-w-max">
          {lines.map((line, i) => (
            <span key={i} className="flex">
              <span
                aria-hidden
                className="sticky left-0 shrink-0 select-none bg-[#0b1118] pr-4 pl-3 text-right text-[#4b5d6e]"
                style={{ width: `${digits + 3}ch` }}
              >
                {i + 1}
              </span>
              <span className="pr-4 whitespace-pre">
                {line.length === 0
                  ? " "
                  : line.map((t, j) => (
                      <span key={j} className={cn(COLOR[t.kind])}>
                        {t.text}
                      </span>
                    ))}
              </span>
            </span>
          ))}
        </code>
      </pre>
    </figure>
  );
}

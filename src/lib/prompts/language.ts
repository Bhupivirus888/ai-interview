import type { Language } from "@/lib/schemas/enums";

export const LANGUAGE_INSTRUCTIONS: Record<Language, string> = {
  ENGLISH: "Write in clear, simple English.",
  HINDI:
    "Write in Hindi using Devanagari script. Keep technical terms (API, database, React, etc.) in English.",
  HINGLISH:
    "Write in Hinglish: Hindi written in Roman script mixed naturally with English, the way Indian professionals talk. Keep technical terms in English.",
};

export function languageRule(language: Language): string {
  return `LANGUAGE RULE: ${LANGUAGE_INSTRUCTIONS[language]} Apply this to every human-readable string value. JSON keys and enum values stay exactly as specified in English.`;
}

/** Trims long free text before putting it in a prompt. */
export function clip(text: string | null | undefined, max: number): string {
  if (!text) return "";
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

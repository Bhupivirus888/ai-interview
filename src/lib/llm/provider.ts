import "server-only";
import { GeminiProvider } from "./gemini";
import { MockProvider } from "./mock";
import { OpenAICompatibleProvider } from "./openai";
import { log } from "@/lib/log";
import { LLMError, type LLMProvider } from "./types";

let cached: LLMProvider | null = null;

/**
 * Reads an env value as pasted into a hosting dashboard: drops surrounding whitespace,
 * quotes and a copied "NAME=" prefix, which would otherwise be sent as part of a key.
 */
export function cleanEnv(name: string, raw: string | undefined): string {
  let v = (raw ?? "").trim();
  if (v.startsWith(`${name}=`)) v = v.slice(name.length + 1).trim();
  if (v.length >= 2 && (v[0] === '"' || v[0] === "'") && v.at(-1) === v[0]) v = v.slice(1, -1).trim();
  return v;
}

function env(name: string): string {
  return cleanEnv(name, process.env[name]);
}

function required(name: string): string {
  const raw = process.env[name];
  const v = cleanEnv(name, raw);
  if (!v) throw new LLMError(`${name} is not set. Add it to .env (see .env.example).`, "config");
  // A safe fingerprint (never the key) so a wrong value on a host can be spotted in the logs.
  log.info("llm.key_loaded", { variable: name, length: v.length, prefix: v.slice(0, 3), cleaned: raw !== v });
  return v;
}

const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const DEFAULT_GEMINI_FALLBACKS = "gemini-3.1-flash-lite,gemini-flash-lite-latest";

/** Primary model + comma-separated fallbacks, without duplicates. */
export function geminiModels(): string[] {
  const primary = env("GEMINI_MODEL") || DEFAULT_GEMINI_MODEL;
  const fallbacks = (env("GEMINI_FALLBACK_MODELS") || DEFAULT_GEMINI_FALLBACKS).split(",").map((m) => m.trim());
  return [...new Set([primary, ...fallbacks].filter(Boolean))];
}

export function getProvider(): LLMProvider {
  if (cached) return cached;
  const which = (env("LLM_PROVIDER") || "gemini").toLowerCase();
  switch (which) {
    case "gemini":
      cached = new GeminiProvider(required("GEMINI_API_KEY"), geminiModels());
      break;
    case "groq":
      cached = new OpenAICompatibleProvider(
        "groq",
        "https://api.groq.com/openai/v1",
        required("GROQ_API_KEY"),
        env("GROQ_MODEL") || "llama-3.3-70b-versatile",
      );
      break;
    case "openai":
      cached = new OpenAICompatibleProvider(
        "openai",
        env("OPENAI_BASE_URL") || "https://api.openai.com/v1",
        env("OPENAI_API_KEY"),
        env("OPENAI_MODEL") || "gpt-4o-mini",
      );
      break;
    case "mock":
      cached = new MockProvider();
      break;
    default:
      throw new LLMError(`Unknown LLM_PROVIDER "${which}". Use gemini, groq, openai or mock.`, "config");
  }
  return cached;
}

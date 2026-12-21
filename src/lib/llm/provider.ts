import "server-only";
import { GeminiProvider } from "./gemini";
import { MockProvider } from "./mock";
import { OpenAICompatibleProvider } from "./openai";
import { LLMError, type LLMProvider } from "./types";

let cached: LLMProvider | null = null;

function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new LLMError(`${name} is not set. Add it to .env (see .env.example).`, "config");
  return v;
}

const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const DEFAULT_GEMINI_FALLBACKS = "gemini-3.1-flash-lite,gemini-flash-lite-latest";

/** Primary model + comma-separated fallbacks, without duplicates. */
export function geminiModels(): string[] {
  const primary = process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;
  const fallbacks = (process.env.GEMINI_FALLBACK_MODELS ?? DEFAULT_GEMINI_FALLBACKS).split(",").map((m) => m.trim());
  return [...new Set([primary, ...fallbacks].filter(Boolean))];
}

export function getProvider(): LLMProvider {
  if (cached) return cached;
  const which = (process.env.LLM_PROVIDER ?? "gemini").toLowerCase();
  switch (which) {
    case "gemini":
      cached = new GeminiProvider(required("GEMINI_API_KEY"), geminiModels());
      break;
    case "groq":
      cached = new OpenAICompatibleProvider(
        "groq",
        "https://api.groq.com/openai/v1",
        required("GROQ_API_KEY"),
        process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
      );
      break;
    case "openai":
      cached = new OpenAICompatibleProvider(
        "openai",
        process.env.OPENAI_BASE_URL || "https://api.openai.com/v1",
        process.env.OPENAI_API_KEY ?? "",
        process.env.OPENAI_MODEL || "gpt-4o-mini",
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

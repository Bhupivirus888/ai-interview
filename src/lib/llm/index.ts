import "server-only";
import type { z } from "zod";
import { log } from "@/lib/log";
import { extractJSON } from "./json";
import { getProvider } from "./provider";
import { LLMError } from "./types";

export { LLMError } from "./types";

const SYSTEM =
  "You are an expert technical interviewer and career coach. " +
  "Always reply with a single valid JSON object and nothing else: no markdown, no code fences, no commentary.";

export interface GenerateOptions {
  /** Per-attempt timeout. */
  timeoutMs?: number;
  /** Extra attempts after the first on transient failures (timeouts, 429, 5xx). */
  retries?: number;
  temperature?: number;
  /** Short label for logs, e.g. "evaluate". Never log prompt content. */
  label?: string;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function callWithRetry(prompt: string, opts: Required<GenerateOptions>): Promise<string> {
  const provider = getProvider();
  let lastErr: unknown;
  for (let attempt = 0; attempt <= opts.retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), opts.timeoutMs);
    try {
      return await provider.complete({ prompt, system: SYSTEM, temperature: opts.temperature, signal: controller.signal });
    } catch (err) {
      lastErr = err;
      const retryable = err instanceof LLMError ? err.retryable : true;
      log.warn("llm.attempt_failed", { label: opts.label, provider: provider.name, attempt, error: (err as Error).message });
      if (!retryable || attempt === opts.retries) break;
      // Overload / rate-limit spikes need a real pause; other transient errors retry sooner.
      const status = err instanceof LLMError ? err.status : undefined;
      const base = status === 429 || status === 503 ? 1500 : 600;
      await sleep(base * 2 ** attempt + Math.random() * 400);
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastErr instanceof LLMError ? lastErr : new LLMError(String(lastErr), "unknown");
}

function describeIssues(error: z.ZodError): string {
  return error.issues.map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`).join("; ");
}

/**
 * Asks the configured LLM for JSON and validates it against `schema`.
 * If the output is not valid JSON or fails validation, asks the model once to fix it.
 */
export async function generateJSON<T>(prompt: string, schema: z.ZodType<T>, options: GenerateOptions = {}): Promise<T> {
  const opts: Required<GenerateOptions> = {
    timeoutMs: options.timeoutMs ?? 20_000,
    retries: options.retries ?? 2,
    temperature: options.temperature ?? 0.4,
    label: options.label ?? "llm",
  };

  const raw = await callWithRetry(prompt, opts);
  let problem: string;
  try {
    const parsed = schema.safeParse(extractJSON(raw));
    if (parsed.success) return parsed.data;
    problem = describeIssues(parsed.error);
  } catch (err) {
    problem = `Invalid JSON: ${(err as Error).message}`;
  }

  log.warn("llm.invalid_output", { label: opts.label, problem: problem.slice(0, 300) });
  const fixPrompt =
    `The JSON below does not match the required format.\nProblems: ${problem}\n\n` +
    `Original task (for reference):\n${prompt}\n\nBroken output:\n${raw.slice(0, 6000)}\n\n` +
    "Fix this JSON so it satisfies the task's required format. Return only the corrected JSON object.";
  const fixedRaw = await callWithRetry(fixPrompt, { ...opts, retries: 0, temperature: 0 });
  try {
    const parsed = schema.safeParse(extractJSON(fixedRaw));
    if (parsed.success) return parsed.data;
    problem = describeIssues(parsed.error);
  } catch (err) {
    problem = (err as Error).message;
  }
  throw new LLMError(`The AI returned an invalid response (${problem.slice(0, 200)})`, "invalid_json");
}

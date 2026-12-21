import { LLMError } from "./types";

/** POST JSON and map transport failures to LLMError (never includes keys or bodies in messages). */
export async function postJSON(url: string, body: unknown, headers: Record<string, string>, signal: AbortSignal) {
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
      signal,
    });
  } catch (err) {
    if (signal.aborted) throw new LLMError("LLM request timed out", "timeout", true);
    throw new LLMError(`LLM network error: ${(err as Error).message}`, "http", true);
  }
  if (!res.ok) {
    const retryable = res.status === 429 || res.status >= 500;
    const detail = (await res.text().catch(() => "")).slice(0, 300);
    throw new LLMError(`LLM HTTP ${res.status}: ${detail}`, "http", retryable, res.status);
  }
  return (await res.json()) as unknown;
}

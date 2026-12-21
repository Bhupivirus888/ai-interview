import { postJSON } from "./http";
import { LLMError, type CompletionRequest, type LLMProvider } from "./types";

interface GeminiResponse {
  candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[];
}

/** Statuses worth trying another model for: overloaded (503), rate limited (429), retired/unknown (404). */
const FALLBACK_STATUSES = new Set([404, 429, 503]);

export class GeminiProvider implements LLMProvider {
  readonly name = "gemini";
  /**
   * @param models Primary model first, then fallbacks tried in order when a model is
   *   overloaded, rate limited or unavailable.
   */
  constructor(
    private readonly apiKey: string,
    private readonly models: string[],
  ) {}

  async complete(req: CompletionRequest): Promise<string> {
    let lastErr: unknown;
    for (const model of this.models) {
      try {
        return await this.completeWith(model, req);
      } catch (err) {
        lastErr = err;
        const status = err instanceof LLMError ? err.status : undefined;
        if (req.signal.aborted || status === undefined || !FALLBACK_STATUSES.has(status)) throw err;
      }
    }
    throw lastErr;
  }

  private async completeWith(model: string, { prompt, system, temperature, signal }: CompletionRequest): Promise<string> {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const data = (await postJSON(
      url,
      {
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature, responseMimeType: "application/json" },
      },
      { "x-goog-api-key": this.apiKey },
      signal,
    )) as GeminiResponse;
    const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
    if (!text) throw new LLMError("Gemini returned an empty response", "http", true);
    return text;
  }
}

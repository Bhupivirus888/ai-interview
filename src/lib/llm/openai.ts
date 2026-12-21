import { postJSON } from "./http";
import { LLMError, type CompletionRequest, type LLMProvider } from "./types";

interface ChatResponse {
  choices?: { message?: { content?: string | null } }[];
}

/** Any OpenAI-compatible chat completions API: OpenAI, Groq, Ollama, LM Studio, etc. */
export class OpenAICompatibleProvider implements LLMProvider {
  constructor(
    readonly name: string,
    private readonly baseUrl: string,
    private readonly apiKey: string,
    private readonly model: string,
  ) {}

  async complete({ prompt, system, temperature, signal }: CompletionRequest): Promise<string> {
    const url = `${this.baseUrl.replace(/\/+$/, "")}/chat/completions`;
    const headers: Record<string, string> = this.apiKey ? { Authorization: `Bearer ${this.apiKey}` } : {};
    const data = (await postJSON(
      url,
      {
        model: this.model,
        temperature,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: prompt },
        ],
      },
      headers,
      signal,
    )) as ChatResponse;
    const text = data.choices?.[0]?.message?.content ?? "";
    if (!text) throw new LLMError(`${this.name} returned an empty response`, "http", true);
    return text;
  }
}

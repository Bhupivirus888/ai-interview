export interface CompletionRequest {
  prompt: string;
  /** Instructions sent as the system message (or Gemini systemInstruction). */
  system: string;
  temperature: number;
  signal: AbortSignal;
}

export interface LLMProvider {
  readonly name: string;
  /** Returns the raw model text, expected (but not guaranteed) to be JSON. */
  complete(req: CompletionRequest): Promise<string>;
}

export class LLMError extends Error {
  constructor(
    message: string,
    readonly kind: "config" | "timeout" | "http" | "invalid_json" | "unknown",
    readonly retryable = false,
    /** HTTP status from the provider, when there was one. */
    readonly status?: number,
  ) {
    super(message);
    this.name = "LLMError";
  }
}

import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { cleanEnv } = await import("@/lib/llm/provider");

describe("cleanEnv", () => {
  it("keeps a plain value", () => {
    expect(cleanEnv("GEMINI_API_KEY", "AQ.abc")).toBe("AQ.abc");
  });

  it("drops whitespace, newlines and quotes pasted with the value", () => {
    expect(cleanEnv("GEMINI_API_KEY", '  "AQ.abc"\n')).toBe("AQ.abc");
    expect(cleanEnv("GEMINI_API_KEY", "'AQ.abc'")).toBe("AQ.abc");
  });

  it("drops a copied NAME= prefix", () => {
    expect(cleanEnv("GEMINI_API_KEY", 'GEMINI_API_KEY="AQ.abc"')).toBe("AQ.abc");
  });

  it("returns an empty string when unset", () => {
    expect(cleanEnv("GEMINI_API_KEY", undefined)).toBe("");
  });
});

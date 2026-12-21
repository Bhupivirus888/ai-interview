import { KEEP_RESULTS, keepLatest } from "@/features/practice/history";
import { describe, expect, it } from "vitest";
import { BatchRequestSchema, LlmBatchSchema } from "@/features/practice/schemas";
import { scorePractice } from "@/features/practice/score";

const good = { question: "What does `typeof null` return?", options: ["object", "null", "undefined", "number"], answer: 0, explanation: "A historic quirk." };

describe("practice MCQ schemas", () => {
  it("accepts letter answers and drops invalid items instead of failing the batch", () => {
    const parsed = LlmBatchSchema.parse({
      questions: [
        { ...good, answer: "B" },
        { ...good, options: ["a", "b", "c"] }, // only 3 options
        { ...good, options: ["x", "x", "y", "z"] }, // duplicate options
      ],
    });
    expect(parsed.questions).toHaveLength(1);
    expect(parsed.questions[0].answer).toBe(1);
  });
  it("fails when no item is valid", () => {
    expect(LlmBatchSchema.safeParse({ questions: [{ question: "?" }] }).success).toBe(false);
  });
  it("validates the batch request", () => {
    expect(BatchRequestSchema.safeParse({ topic: "SQL", difficulty: "MEDIUM", count: 5 }).success).toBe(true);
    expect(BatchRequestSchema.safeParse({ topic: "S", difficulty: "MEDIUM", count: 5 }).success).toBe(false);
    expect(BatchRequestSchema.safeParse({ topic: "SQL", difficulty: "EXPERT", count: 5 }).success).toBe(false);
    expect(BatchRequestSchema.safeParse({ topic: "SQL", difficulty: "EASY", count: 11 }).success).toBe(false);
  });
});

describe("scorePractice", () => {
  it("counts correct, incorrect and skipped", () => {
    const qs = [1, 2, 3, 4].map((n) => ({ ...good, id: `q${n}`, answer: 2 }));
    expect(scorePractice(qs, { q1: 2, q2: 0, q3: 2 })).toEqual({ total: 4, answered: 3, correct: 2, incorrect: 1, skipped: 1 });
  });
});

describe("practice highlighter", () => {
  it("colours keywords, strings, comments, numbers, calls and types", async () => {
    const { tokenize, toLines } = await import("@/features/practice/highlight");
    const tokens = tokenize('// hi\nconst x: Fiber = make("a", 42);', "ts").filter((t) => t.kind !== "plain");
    expect(tokens.map((t) => `${t.kind}:${t.text}`)).toEqual([
      "comment:// hi",
      "keyword:const",
      "type:Fiber",
      "function:make",
      'string:"a"',
      "number:42",
    ]);
    expect(toLines(tokenize("a\n\nb"))).toHaveLength(3);
  });
  it("treats SQL keywords case-insensitively and -- as a comment", async () => {
    const { tokenize } = await import("@/features/practice/highlight");
    const kinds = tokenize("SELECT name FROM users -- all", "sql").filter((t) => t.kind !== "plain");
    expect(kinds.map((t) => t.kind)).toEqual(["keyword", "keyword", "comment"]);
  });
});

describe("practice highlighter: properties and primitives", () => {
  it("does not colour property names as keywords and colours primitive types", async () => {
    const { tokenize } = await import("@/features/practice/highlight");
    const kinds = Object.fromEntries(
      tokenize("function f(a: boolean) { return a.type === { type: 1 }.key; }", "ts")
        .filter((t) => t.kind !== "plain")
        .map((t) => [t.text, t.kind]),
    );
    expect(kinds).toEqual({ function: "keyword", f: "function", boolean: "type", return: "keyword", "1": "number" });
  });
});

describe("practice highlighter: keywords before a colon", () => {
  it("keeps else:, try: and default: as keywords", async () => {
    const { tokenize } = await import("@/features/practice/highlight");
    const kw = (code: string, lang: string) => tokenize(code, lang).filter((t) => t.kind === "keyword").map((t) => t.text);
    expect(kw("if x:\n    pass\nelse:\n    pass", "python")).toEqual(["if", "pass", "else", "pass"]);
    expect(kw("switch (a) { default: return 1; }", "js")).toEqual(["switch", "default", "return"]);
  });
});

describe("practice history", () => {
  const entry = (n: number) => ({ id: String(n), topic: `t${n}`, difficulty: "EASY" as const, correct: 1, total: 2, seconds: 3, finishedAt: n });

  it("keeps only the newest 10 results, newest first", () => {
    let list: ReturnType<typeof keepLatest> = [];
    for (let i = 1; i <= 12; i++) list = keepLatest(list, entry(i));
    expect(list).toHaveLength(KEEP_RESULTS);
    expect(list[0].id).toBe("12");
    expect(list.at(-1)?.id).toBe("3");
  });

  it("does not save the same run twice", () => {
    const list = keepLatest(keepLatest([], entry(1)), entry(1));
    expect(list).toHaveLength(1);
  });
});

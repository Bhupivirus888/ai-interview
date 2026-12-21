import { describe, expect, it } from "vitest";
import { AnswerInputSchema, CreateSessionSchema } from "@/lib/schemas/api";
import { EvaluationSchema, NextQuestionSchema, ReportSchema, readinessFromScore } from "@/lib/schemas/llm";
import { ProfileSchema } from "@/lib/schemas/profile";
import { extractJSON } from "@/lib/llm/json";

describe("ProfileSchema", () => {
  it("fills missing fields with empty values", () => {
    const p = ProfileSchema.parse({ name: "Asha" });
    expect(p).toMatchObject({ name: "Asha", totalExperienceYears: 0, skills: [], projects: [] });
  });
  it("tolerates nulls, numeric strings and single strings", () => {
    const p = ProfileSchema.parse({ name: null, totalExperienceYears: "3.5", skills: "React", projects: [{ name: "Shop", techStack: null }] });
    expect(p.name).toBe("");
    expect(p.totalExperienceYears).toBe(3.5);
    expect(p.skills).toEqual(["React"]);
    expect(p.projects[0]).toEqual({ name: "Shop", description: "", techStack: [] });
  });
});

describe("NextQuestionSchema", () => {
  const base = { question: "How does indexing speed up queries?", category: "technical", topic: "Databases", difficulty: "Medium", expectedPoints: ["a", "b", "c"] };
  it("normalises enum casing and drops empty spokenIntro", () => {
    const q = NextQuestionSchema.parse({ ...base, spokenIntro: "" });
    expect(q.category).toBe("TECHNICAL");
    expect(q.difficulty).toBe("medium");
    expect(q.spokenIntro).toBeUndefined();
  });
  it("trims expectedPoints to 6 and rejects fewer than 2", () => {
    expect(NextQuestionSchema.parse({ ...base, expectedPoints: ["1", "2", "3", "4", "5", "6", "7", "8"] }).expectedPoints).toHaveLength(6);
    expect(NextQuestionSchema.safeParse({ ...base, expectedPoints: ["only one"] }).success).toBe(false);
  });
  it("rejects unknown categories", () => {
    expect(NextQuestionSchema.safeParse({ ...base, category: "TRIVIA" }).success).toBe(false);
  });
});

describe("EvaluationSchema", () => {
  const base = { verdict: "ok", whatWasGood: [], successKeys: ["x"], communicationTip: "t", idealAnswer: "i", spokenFeedback: "s", followUpSuggested: false };
  it("clamps and coerces the score", () => {
    expect(EvaluationSchema.parse({ ...base, score: "7" }).score).toBe(7);
    expect(EvaluationSchema.parse({ ...base, score: 14 }).score).toBe(10);
    expect(EvaluationSchema.parse({ ...base, score: -3 }).score).toBe(0);
    expect(EvaluationSchema.parse({ ...base, score: 6.66 }).score).toBe(6.7);
  });
  it("rejects a non-numeric score and missing fields", () => {
    expect(EvaluationSchema.safeParse({ ...base, score: "great" }).success).toBe(false);
    expect(EvaluationSchema.safeParse({ score: 5 }).success).toBe(false);
  });
});

describe("ReportSchema", () => {
  it("accepts a valid report and normalises readiness/priority casing", () => {
    const r = ReportSchema.parse({
      overallScore: 6.5, readiness: "almost ready", summary: "s", strengths: ["a"], improvements: ["b"],
      topicScores: [{ topic: "SQL", score: "6" }], communication: { clarity: "c", confidence: "c", structure: "c" },
      studyPlan: [{ topic: "SQL", whatToStudy: "joins", priority: "HIGH" }, { topic: "X", whatToStudy: "y", priority: "urgent" }],
      topTips: ["t"],
    });
    expect(r.readiness).toBe("Almost ready");
    expect(r.studyPlan.map((s) => s.priority)).toEqual(["high", "medium"]);
    expect(r.topicScores[0].score).toBe(6);
  });
  it("maps scores to readiness labels", () => {
    expect(readinessFromScore(3)).toBe("Not ready");
    expect(readinessFromScore(5)).toBe("Needs practice");
    expect(readinessFromScore(7)).toBe("Almost ready");
    expect(readinessFromScore(8.5)).toBe("Interview ready");
  });
});

describe("API input schemas", () => {
  const session = { resumeId: "r1", role: "Backend Dev", level: "MID", interviewType: "MIXED", language: "HINGLISH", durationMinutes: 30 };
  it("validates custom duration bounds (5–120, integer)", () => {
    expect(CreateSessionSchema.safeParse(session).success).toBe(true);
    expect(CreateSessionSchema.safeParse({ ...session, durationMinutes: 4 }).success).toBe(false);
    expect(CreateSessionSchema.safeParse({ ...session, durationMinutes: 121 }).success).toBe(false);
    expect(CreateSessionSchema.safeParse({ ...session, durationMinutes: 12.5 }).success).toBe(false);
  });
  it("lets role and interview type be left out (role comes from the resume)", () => {
    const parsed = CreateSessionSchema.parse({ resumeId: "r1", level: "MID", language: "ENGLISH", durationMinutes: 10 });
    expect(parsed.role).toBeUndefined();
    expect(parsed.interviewType).toBe("MIXED");
  });
  it("rejects unknown languages and levels", () => {
    expect(CreateSessionSchema.safeParse({ ...session, language: "TAMIL" }).success).toBe(false);
    expect(CreateSessionSchema.safeParse({ ...session, level: "LEAD" }).success).toBe(false);
  });
  it("defaults skipped to false on answers", () => {
    const a = AnswerInputSchema.parse({ questionId: "q", transcript: "hi", durationSeconds: 3, elapsedSeconds: 10 });
    expect(a.skipped).toBe(false);
  });
});

describe("extractJSON", () => {
  it("parses plain, fenced and chatty model output", () => {
    expect(extractJSON('{"a":1}')).toEqual({ a: 1 });
    expect(extractJSON('```json\n{"a":2}\n```')).toEqual({ a: 2 });
    expect(extractJSON('Sure! Here it is: {"a":3} Hope that helps.')).toEqual({ a: 3 });
    const withCode = { q: "What prints?\n```js\nconsole.log({ a: 1 })\n```" };
    expect(extractJSON(JSON.stringify(withCode))).toEqual(withCode);
    expect(extractJSON("```json\n" + JSON.stringify(withCode) + "\n```")).toEqual(withCode);
  });
  it("throws when there is no JSON", () => {
    expect(() => extractJSON("no json here")).toThrow();
  });
});

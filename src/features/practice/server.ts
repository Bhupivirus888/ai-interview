import { randomUUID } from "node:crypto";
import { generateJSON } from "@/lib/llm";
import { mockMcqs } from "./mock";
import { mcqPrompt } from "./prompt";
import { LlmBatchSchema, type BatchRequest, type Mcq } from "./schemas";

const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Shuffles the options so the correct one is not always in the same place. */
function shuffle(q: Omit<Mcq, "id">): Omit<Mcq, "id"> {
  const order = [0, 1, 2, 3];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return { ...q, options: order.map((i) => q.options[i]), answer: order.indexOf(q.answer) };
}

/** Generates a batch of new MCQs for the topic, skipping any already asked. */
export async function generateMcqs(input: BatchRequest): Promise<Mcq[]> {
  const raw =
    (process.env.LLM_PROVIDER ?? "").toLowerCase() === "mock"
      ? mockMcqs(input)
      : (
          await generateJSON(mcqPrompt(input), LlmBatchSchema, {
            timeoutMs: 30_000,
            retries: 2,
            temperature: 0.7,
            label: "practice_mcq",
          })
        ).questions;

  const seen = new Set(input.avoid.map(normalize));
  const fresh: Mcq[] = [];
  for (const q of raw) {
    const key = normalize(q.question);
    if (seen.has(key)) continue;
    seen.add(key);
    fresh.push({ id: randomUUID(), ...shuffle(q) });
  }
  return fresh.slice(0, input.count);
}

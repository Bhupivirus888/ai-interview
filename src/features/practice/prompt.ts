import type { BatchRequest } from "./schemas";

export const TASK_PRACTICE_MCQ = "TASK: PRACTICE_MCQ";

const LEVEL: Record<BatchRequest["difficulty"], string> = {
  EASY: "easy: core definitions and basic usage",
  MEDIUM: "medium: practical usage, common pitfalls and reading short code",
  HARD: "hard: edge cases, internals, performance and tricky code output",
  MIXED: "a mix of easy, medium and hard",
};

export function mcqPrompt({ topic, difficulty, count, avoid }: BatchRequest): string {
  return `${TASK_PRACTICE_MCQ}
Write ${count} multiple-choice practice questions on the topic below.

TOPIC: ${topic}
DIFFICULTY: ${LEVEL[difficulty]}

RULES
- Each question has exactly 4 options and exactly one correct option.
- Cover different sub-topics; do not repeat a question or ask the same thing twice.
- Keep questions short and unambiguous. For code questions, put the code inside the question using a fenced block (\`\`\`language ... \`\`\`).
- Options must stand alone: never use "All of the above", "None of the above", "Both A and B" or anything that refers to another option by letter.
- explanation: 1-3 sentences on why the correct option is right (and, if useful, why a tempting wrong option is wrong).
- Write in English unless the topic itself is about another language.
${avoid.length ? `\nDO NOT REPEAT THESE QUESTIONS:\n${avoid.map((q) => `- ${q}`).join("\n")}\n` : ""}
Return JSON with exactly this shape:
{
  "questions": [
    { "question": string, "options": [string, string, string, string], "answer": number (0-3, index of the correct option), "explanation": string }
  ]
}`;
}

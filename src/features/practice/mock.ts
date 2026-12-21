import type { BatchRequest } from "./schemas";

/** Offline questions for LLM_PROVIDER=mock, so the feature works without an API key. */
export function mockMcqs({ topic, count, avoid }: BatchRequest) {
  const start = avoid.length;
  return Array.from({ length: count }, (_, i) => {
    const n = start + i + 1;
    if (n % 5 === 2) {
      return {
        question: `Sample question ${n}: what does this ${topic} snippet log?\n\n\`\`\`typescript\n// Same tree position: check key & element type\nexport function shouldReuse(prev: Fiber, next: Element): boolean {\n  if (prev.key !== next.key) {\n    return false;\n  }\n  return prev.type === next.type;\n}\nconsole.log(shouldReuse({ key: "a", type: "div" }, { key: "a", type: "div" }), 42);\n\`\`\``,
        options: ["true 42", "false 42", "undefined 42", "It throws a TypeError"],
        answer: 0,
        explanation: "Keys and types match, so `shouldReuse` returns `true`, then 42 is logged.",
      };
    }
    return {
      question: `Sample question ${n} about ${topic}: which statement is correct?`,
      options: [`Correct statement ${n} about ${topic}`, `A common misconception ${n}`, `An unrelated claim ${n}`, `A partly true claim ${n}`],
      answer: 0,
      explanation: `This is sample question ${n}. The first statement is correct; the others are common mix-ups. Set LLM_PROVIDER to a real model for real questions.`,
    };
  });
}

import { TASK_EVALUATE, TASK_FINAL_REPORT, TASK_NEXT_QUESTION, TASK_PARSE_RESUME } from "@/lib/prompts";
import type { CompletionRequest, LLMProvider } from "./types";

/**
 * Offline provider for trying the app without an API key (LLM_PROVIDER=mock).
 * Produces plausible, schema-valid JSON. It does not actually understand answers.
 */

const KNOWN_SKILLS = [
  "JavaScript", "TypeScript", "React", "Next.js", "Node.js", "Python", "Java", "PHP", "Magento",
  "Laravel", "SQL", "MySQL", "PostgreSQL", "MongoDB", "Redis", "AWS", "Docker", "Kubernetes",
  "GraphQL", "REST", "HTML", "CSS", "Tailwind", "Git", "Linux", "Django", "Spring",
];

const QUESTION_BANK = [
  { question: "Tell me a little about yourself and your recent work.", category: "INTRO", topic: "Introduction", difficulty: "easy" },
  { question: "Walk me through the most challenging project on your resume. What was your role?", category: "PROJECT", topic: "Key project", difficulty: "medium", spokenIntro: "Great, let's talk about your projects." },
  { question: "How would you find and fix a slow database query in production?", category: "TECHNICAL", topic: "Database performance", difficulty: "medium" },
  { question: "Tell me about a time you disagreed with a teammate. How did you resolve it?", category: "BEHAVIOURAL", topic: "Teamwork", difficulty: "medium" },
  { question: "What is the difference between authentication and authorization, and how have you implemented them?", category: "TECHNICAL", topic: "Security", difficulty: "medium" },
  { question: "How do you make sure the code you ship is reliable?", category: "TECHNICAL", topic: "Testing", difficulty: "medium" },
  { question: "Explain how you would design a simple URL shortener.", category: "TECHNICAL", topic: "System design", difficulty: "hard" },
  { question: "Describe a situation where you had to learn a new technology quickly.", category: "BEHAVIOURAL", topic: "Learning", difficulty: "easy" },
  { question: "How does caching improve performance, and what are its risks?", category: "TECHNICAL", topic: "Caching", difficulty: "medium" },
  { question: "Looking back on this interview, what would you like to improve in your skills next?", category: "BEHAVIOURAL", topic: "Wrap-up", difficulty: "easy" },
];

function after(prompt: string, label: string): string {
  const i = prompt.indexOf(label);
  return i >= 0 ? prompt.slice(i + label.length) : "";
}

function parseResume(prompt: string) {
  const text = after(prompt, "RESUME TEXT:");
  const lower = text.toLowerCase();
  const skills = KNOWN_SKILLS.filter((s) => lower.includes(s.toLowerCase()));
  const years = text.match(/(\d+(?:\.\d+)?)\+?\s*(?:years|yrs)/i);
  const firstLine = text.replace(/"""/g, "").split("\n").map((l) => l.trim()).find((l) => l.length > 2) ?? "";
  return {
    name: firstLine.length < 40 ? firstLine : "",
    totalExperienceYears: years ? Number(years[1]) : 0,
    currentRole: "",
    skills: skills.filter((s) => !["Git", "Docker", "Linux", "AWS", "Kubernetes"].includes(s)),
    tools: skills.filter((s) => ["Git", "Docker", "Linux", "AWS", "Kubernetes"].includes(s)),
    projects: [],
    education: [],
    achievements: [],
  };
}

function nextQuestion(prompt: string) {
  const n = Number(prompt.match(/Question number: (\d+)/)?.[1] ?? "1");
  const remaining = Number(prompt.match(/Remaining time: about ([\d.]+)/)?.[1] ?? "10");
  const pick = remaining < 3 && n > 1 ? QUESTION_BANK[QUESTION_BANK.length - 1] : QUESTION_BANK[(n - 1) % QUESTION_BANK.length];
  return {
    ...pick,
    expectedPoints: [
      "Gives a clear, structured answer",
      "Explains the key concept correctly",
      "Uses a concrete example from real experience",
      "Mentions trade-offs or results",
    ],
  };
}

function evaluate(prompt: string) {
  const transcript = after(prompt, "CANDIDATE'S ANSWER (speech-to-text transcript):").split("RULES")[0].replace(/"""/g, "").trim();
  const words = transcript === "(empty)" ? 0 : transcript.split(/\s+/).filter(Boolean).length;
  const score = words === 0 ? 0 : Math.min(9, Math.max(2, Math.round(words / 12) + 3));
  const good = score >= 5;
  return {
    score,
    verdict: words === 0 ? "No answer was given." : good ? "A solid answer with room for more depth." : "A start, but too brief.",
    whatWasGood: words === 0 ? [] : ["You addressed the question directly", ...(good ? ["You gave some useful detail"] : [])],
    successKeys: ["Give a concrete example from your own work", "Explain the trade-offs", "Finish with the result or impact"],
    coveredTags: words === 0 ? [] : ["Direct answer", ...(good ? ["Useful detail"] : [])],
    missingTags: ["Real example", "Trade-offs", "Result / impact"],
    communicationTip: "Use a simple structure: context, what you did, and the result.",
    idealAnswer:
      "A strong answer states the core idea in one sentence, then explains how it works. It gives a real example from the candidate's experience, mentions the trade-offs considered, and ends with the measurable result.",
    spokenFeedback: words === 0 ? "No problem, let's move on." : `${good ? "Good answer" : "Okay"}, ${score} out of 10. Try adding a concrete example next time.`,
    followUpSuggested: score < 5 && words > 0,
  };
}

function report(prompt: string) {
  const overall = Number(prompt.match(/use EXACTLY this value\): ([\d.]+)/)?.[1] ?? "0");
  const topics = [...prompt.matchAll(/^Q\d+ \[[A-Z_]+ \| (.+?)\] score (\d+(?:\.\d+)?)/gm)].map((m) => ({ topic: m[1], score: Number(m[2]) }));
  return {
    overallScore: overall,
    readiness: overall >= 8 ? "Interview ready" : overall >= 6.5 ? "Almost ready" : overall >= 4.5 ? "Needs practice" : "Not ready",
    summary:
      "You completed the mock interview and answered the questions with reasonable confidence. Your answers were on topic but often stayed at a high level. Adding real examples and clear structure will raise your scores quickly.",
    strengths: ["Stayed on topic", "Comfortable talking about your projects", "Calm, steady delivery"],
    improvements: ["Add concrete examples with results", "Explain trade-offs, not just definitions", "Structure answers: context, action, result"],
    topicScores: topics,
    communication: {
      clarity: "Mostly clear, with a few long sentences.",
      confidence: "Generally confident; some hesitation on harder questions.",
      structure: "Answers would benefit from a clearer beginning, middle and end.",
    },
    studyPlan: [
      { topic: "Answer structure (STAR)", whatToStudy: "Practise answering with Situation, Task, Action, Result.", priority: "high" },
      { topic: "Core fundamentals", whatToStudy: "Revise the main concepts for your target role.", priority: "medium" },
      { topic: "Project storytelling", whatToStudy: "Prepare a 2-minute story for each resume project.", priority: "low" },
    ],
    topTips: ["Lead with a one-line answer, then expand", "Always back claims with an example", "Pause instead of using filler words"],
  };
}

export class MockProvider implements LLMProvider {
  readonly name = "mock";

  async complete({ prompt }: CompletionRequest): Promise<string> {
    await new Promise((r) => setTimeout(r, 400 + Math.random() * 500));
    let result: unknown;
    if (prompt.includes(TASK_PARSE_RESUME)) result = parseResume(prompt);
    else if (prompt.includes(TASK_EVALUATE)) result = evaluate(prompt);
    else if (prompt.includes(TASK_FINAL_REPORT)) result = report(prompt);
    else if (prompt.includes(TASK_NEXT_QUESTION)) result = nextQuestion(prompt);
    else result = {};
    return JSON.stringify(result);
  }
}

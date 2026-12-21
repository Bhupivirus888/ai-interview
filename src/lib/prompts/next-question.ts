import type { InterviewType, Language, Level } from "@/lib/schemas/enums";
import type { Profile } from "@/lib/schemas/profile";
import { clip, languageRule } from "./language";

export const TASK_NEXT_QUESTION = "TASK: NEXT_QUESTION";

export interface PreviousTurn {
  order: number;
  question: string;
  category: string;
  topic: string;
  score: number | null;
  skipped: boolean;
  answerSummary: string;
}

export interface NextQuestionContext {
  profile: Profile;
  role: string;
  level: Level;
  interviewType: InterviewType;
  jobDescription?: string | null;
  language: Language;
  previous: PreviousTurn[];
  remainingMinutes: number;
  questionNumber: number;
  /** Rough number of questions that still fit in the remaining time. */
  estimatedQuestionsLeft: number;
}

const TYPE_GUIDE: Record<InterviewType, string> = {
  TECHNICAL: "Technical interview: focus on skills, concepts, problem solving and the candidate's projects.",
  HR: "HR & behavioural interview: focus on motivation, teamwork, conflict, ownership, career goals and situation-based questions (STAR).",
  MIXED: "Mixed interview: mostly technical and project questions, plus a behavioural (situation-based) question roughly every 3-4 questions.",
};

function formatHistory(previous: PreviousTurn[]): string {
  if (previous.length === 0) return "(none yet: this is the first question)";
  return previous
    .map((p) => {
      const score = p.skipped ? "SKIPPED" : p.score === null ? "not scored" : `${p.score}/10`;
      return `${p.order}. [${p.category} | topic: ${p.topic} | ${score}] Q: ${clip(p.question, 220)}\n   Answer summary: ${clip(p.answerSummary, 220) || "(no answer)"}`;
    })
    .join("\n");
}

export function nextQuestionPrompt(ctx: NextQuestionContext): string {
  const last = ctx.previous.at(-1);
  const lastWasFollowUp = last?.category === "FOLLOW_UP";
  const p = ctx.profile;
  const projects = p.projects
    .map((pr) => `- ${pr.name}: ${clip(pr.description, 160)} [${pr.techStack.join(", ")}]`)
    .join("\n");

  return `${TASK_NEXT_QUESTION}
You are conducting a live, spoken mock interview. Write the NEXT single question.

${languageRule(ctx.language)}

INTERVIEW SETTINGS
- Target role: ${ctx.role}
- Experience level: ${ctx.level}
- ${TYPE_GUIDE[ctx.interviewType]}
- Question number: ${ctx.questionNumber}
- Remaining time: about ${ctx.remainingMinutes.toFixed(1)} minutes (roughly ${ctx.estimatedQuestionsLeft} more question(s) fit)

CANDIDATE PROFILE (from their resume)
- Name: ${p.name || "(unknown)"} | Current role: ${p.currentRole || "(unknown)"} | Experience: ${p.totalExperienceYears} years
- Skills: ${p.skills.join(", ") || "(none listed)"}
- Tools: ${p.tools.join(", ") || "(none listed)"}
- Projects:
${projects || "(none listed)"}
- Education: ${p.education.join("; ") || "(none listed)"}

JOB DESCRIPTION
${ctx.jobDescription ? clip(ctx.jobDescription, 3000) : "(not provided)"}

PREVIOUS QUESTIONS
${formatHistory(ctx.previous)}

RULES
1. If this is question 1, ask one short intro question ("Tell me about yourself" or similar), category INTRO. After that, move to resume-based questions.
2. Ask about the candidate's ACTUAL skills and projects from the resume, and about the job description if one was given.
3. Match the difficulty to the ${ctx.level} level and adapt: after a score of 8 or more go a bit deeper; after a score of 4 or less (or a skip) ask an easier question on the same topic or move to a new topic.
4. ${lastWasFollowUp ? "The previous question was already a follow-up: do NOT ask another follow-up now. Move to a new question." : "If the last answer was vague or incomplete you MAY ask ONE follow-up on it (category FOLLOW_UP)."}
5. Cover different topics. Never ask about a topic that already appears twice in the previous questions. Never repeat a previous question.
6. ${ctx.interviewType === "MIXED" ? "Include a behavioural, situation-based question roughly every 3-4 questions (category BEHAVIOURAL)." : ctx.interviewType === "HR" ? "Most questions should be BEHAVIOURAL." : "Prefer TECHNICAL and PROJECT questions."}
7. The question must be speakable in under 20 seconds (max ~40 words) and ask ONE thing at a time. No lists of sub-questions.
8. ${ctx.remainingMinutes < 3 ? "Fewer than 3 minutes remain: ask a final wrap-up question (e.g. what they would improve, or a closing reflection)." : "Plan the question so it can be answered in about 2 minutes."}
9. expectedPoints: 3 to 6 short points a strong answer would cover (used to grade the answer).
10. spokenIntro (optional): a short natural lead-in, max 12 words, e.g. "Okay, let's talk about your Magento project." Do not repeat the question in it.

Return JSON with exactly this shape:
{
  "question": string,
  "category": "INTRO" | "TECHNICAL" | "PROJECT" | "BEHAVIOURAL" | "FOLLOW_UP",
  "topic": string (2-4 words, in English),
  "difficulty": "easy" | "medium" | "hard",
  "expectedPoints": string[],
  "spokenIntro": string (optional)
}`;
}

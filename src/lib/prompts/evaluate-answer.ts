import type { Language, Level } from "@/lib/schemas/enums";
import { clip, languageRule } from "./language";

export const TASK_EVALUATE = "TASK: EVALUATE_ANSWER";

export interface EvaluateInput {
  question: string;
  expectedPoints: string[];
  transcript: string;
  level: Level;
  language: Language;
}

export function evaluateAnswerPrompt({ question, expectedPoints, transcript, level, language }: EvaluateInput): string {
  return `${TASK_EVALUATE}
Evaluate a candidate's spoken answer in a mock interview. The candidate's level is ${level}.

${languageRule(language)}

QUESTION:
${question}

EXPECTED POINTS (a strong answer covers most of these):
${expectedPoints.map((p, i) => `${i + 1}. ${p}`).join("\n")}

CANDIDATE'S ANSWER (speech-to-text transcript):
"""
${clip(transcript, 8000) || "(empty)"}
"""

RULES
- The transcript comes from speech recognition and may contain errors, missing punctuation or broken words. Judge the MEANING, not grammar or spelling.
- Score 0-10 with this rubric: correctness 40%, depth and coverage of the expected points 30%, use of a real example or experience 15%, clarity and structure 15%.
- Be fair and consistent for a ${level} candidate. Do not give 9-10 unless the answer is truly strong.
- If the answer is empty or completely off-topic, give 0-2 and say so kindly.
- whatWasGood: 1-4 specific things they got right (may be empty if nothing).
- successKeys: 2-5 important points they missed and should also have explained.
- coveredTags: a 1-4 word title for each point they covered well (same order as whatWasGood), e.g. "State-vector sync".
- missingTags: a 1-4 word title for each missed point (same order as successKeys), e.g. "Snapshot compaction".
- communicationTip: one tip on how they spoke (structure, filler words, confidence).
- idealAnswer: a concise model answer, 3-6 sentences.
- spokenFeedback: at most 25 words, natural and encouraging, to be read aloud. Include the score, e.g. "Good answer, 7 out of 10. You could also mention indexing."
- followUpSuggested: true if the answer was vague or incomplete enough to deserve one follow-up question.

Return JSON with exactly this shape:
{
  "score": number,
  "verdict": string,
  "whatWasGood": string[],
  "successKeys": string[],
  "coveredTags": string[],
  "missingTags": string[],
  "communicationTip": string,
  "idealAnswer": string,
  "spokenFeedback": string,
  "followUpSuggested": boolean
}`;
}

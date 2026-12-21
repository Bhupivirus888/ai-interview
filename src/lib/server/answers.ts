import "server-only";
import { generateJSON } from "@/lib/llm";
import { evaluateAnswerPrompt } from "@/lib/prompts";
import { LanguageSchema, LevelSchema, type Language } from "@/lib/schemas/enums";
import { EvaluationSchema, type Evaluation } from "@/lib/schemas/llm";
import type { AnswerDTO } from "@/lib/types";
import { prisma } from "./db";
import { serializeAnswer, type SessionWithQuestions } from "./serialize";
import { HttpError } from "./api";

interface SubmitInput {
  questionId: string;
  transcript: string;
  durationSeconds: number;
  skipped: boolean;
}

const LOCAL_TEXT: Record<Language, { skipped: Evaluation; empty: Evaluation }> = {
  ENGLISH: {
    skipped: localEval("Question skipped.", "Okay, let's move on."),
    empty: localEval("No answer was given.", "No answer this time, that's okay. Let's move on."),
  },
  HINDI: {
    skipped: localEval("प्रश्न छोड़ दिया गया।", "ठीक है, आगे बढ़ते हैं।"),
    empty: localEval("कोई उत्तर नहीं दिया गया।", "कोई बात नहीं, आगे बढ़ते हैं।"),
  },
  HINGLISH: {
    skipped: localEval("Question skip kiya gaya.", "Theek hai, aage badhte hain."),
    empty: localEval("Koi answer nahi diya gaya.", "Koi baat nahi, aage badhte hain."),
  },
};

function localEval(verdict: string, spokenFeedback: string): Evaluation {
  return {
    score: 0,
    verdict,
    whatWasGood: [],
    successKeys: [],
    coveredTags: [],
    missingTags: [],
    communicationTip: "",
    idealAnswer: "-",
    spokenFeedback,
    followUpSuggested: false,
  };
}

const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

/**
 * Saves the answer first (so a crash never loses the transcript), then evaluates it.
 * Idempotent: an already evaluated answer is returned as is; an unevaluated one is re-evaluated.
 */
export async function submitAnswer(session: SessionWithQuestions, input: SubmitInput): Promise<AnswerDTO> {
  const question = session.questions.find((q) => q.id === input.questionId);
  if (!question) throw new HttpError(404, "Question not found", "not_found");
  if (question.answer && (question.answer.evaluationJson || question.answer.skipped)) return serializeAnswer(question.answer);

  const transcript = input.transcript.trim();
  const language = LanguageSchema.parse(session.language);
  const answer = await prisma.answer.upsert({
    where: { questionId: question.id },
    create: { questionId: question.id, transcript, durationSeconds: input.durationSeconds, skipped: input.skipped, score: 0 },
    update: transcript ? { transcript, durationSeconds: input.durationSeconds, skipped: input.skipped } : {},
  });

  let evaluation: Evaluation;
  if (answer.skipped) {
    evaluation = LOCAL_TEXT[language].skipped;
  } else if (wordCount(answer.transcript) < 2) {
    evaluation = LOCAL_TEXT[language].empty;
  } else {
    let expectedPoints: string[] = [];
    try {
      expectedPoints = JSON.parse(question.expectedPointsJson);
    } catch {
      /* keep empty */
    }
    evaluation = await generateJSON(
      evaluateAnswerPrompt({
        question: question.text,
        expectedPoints,
        transcript: answer.transcript,
        level: LevelSchema.parse(session.level),
        language,
      }),
      EvaluationSchema,
      { timeoutMs: 25_000, retries: 2, temperature: 0.2, label: "evaluate" },
    );
  }

  const saved = await prisma.answer.update({
    where: { id: answer.id },
    data: { evaluationJson: JSON.stringify(evaluation), score: evaluation.score },
  });
  return serializeAnswer(saved);
}

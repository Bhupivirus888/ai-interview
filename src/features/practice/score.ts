import type { Mcq } from "./schemas";

export interface PracticeScore {
  total: number;
  answered: number;
  correct: number;
  incorrect: number;
  skipped: number;
}

export function scorePractice(questions: Mcq[], answers: Record<string, number>): PracticeScore {
  let correct = 0;
  let answered = 0;
  for (const q of questions) {
    if (!(q.id in answers)) continue;
    answered++;
    if (answers[q.id] === q.answer) correct++;
  }
  return { total: questions.length, answered, correct, incorrect: answered - correct, skipped: questions.length - answered };
}

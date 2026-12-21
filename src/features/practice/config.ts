/** Practice MCQs: questions per practice set and how many are fetched per request. */
export const PRACTICE_SIZE = 25;
export const BATCH_SIZE = 5;

export const DIFFICULTIES = ["EASY", "MEDIUM", "HARD", "MIXED"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  EASY: "Easy",
  MEDIUM: "Medium",
  HARD: "Hard",
  MIXED: "Mixed",
};

export const TOPIC_SUGGESTIONS = ["JavaScript", "React", "Node.js", "SQL", "Python", "Java", "DSA", "System design", "Git", "CSS"];

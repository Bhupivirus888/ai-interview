import { z } from "zod";

export const LEVELS = ["FRESHER", "JUNIOR", "MID", "SENIOR"] as const;
export const INTERVIEW_TYPES = ["TECHNICAL", "HR", "MIXED"] as const;
export const LANGUAGES = ["ENGLISH", "HINDI", "HINGLISH"] as const;
export const SESSION_STATUSES = ["SETUP", "LIVE", "PAUSED", "COMPLETED", "ABANDONED"] as const;
export const CATEGORIES = ["INTRO", "TECHNICAL", "PROJECT", "BEHAVIOURAL", "FOLLOW_UP"] as const;
export const DIFFICULTIES = ["easy", "medium", "hard"] as const;

export const LevelSchema = z.enum(LEVELS);
export const InterviewTypeSchema = z.enum(INTERVIEW_TYPES);
export const LanguageSchema = z.enum(LANGUAGES);
export const SessionStatusSchema = z.enum(SESSION_STATUSES);
export const CategorySchema = z.enum(CATEGORIES);
export const DifficultySchema = z.enum(DIFFICULTIES);

export type Level = z.infer<typeof LevelSchema>;
export type InterviewType = z.infer<typeof InterviewTypeSchema>;
export type Language = z.infer<typeof LanguageSchema>;
export type SessionStatus = z.infer<typeof SessionStatusSchema>;
export type Category = z.infer<typeof CategorySchema>;
export type Difficulty = z.infer<typeof DifficultySchema>;

export const LEVEL_LABELS: Record<Level, string> = {
  FRESHER: "Fresher",
  JUNIOR: "Junior",
  MID: "Mid",
  SENIOR: "Senior",
};
export const INTERVIEW_TYPE_LABELS: Record<InterviewType, string> = {
  TECHNICAL: "Technical",
  HR: "HR & Behavioural",
  MIXED: "Mixed",
};
export const LANGUAGE_LABELS: Record<Language, string> = {
  ENGLISH: "English",
  HINDI: "Hindi",
  HINGLISH: "Hinglish",
};

export const MIN_DURATION = 5;
export const MAX_DURATION = 120;

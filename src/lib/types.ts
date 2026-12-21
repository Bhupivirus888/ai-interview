import type { Category, Difficulty, InterviewType, Language, Level, SessionStatus } from "@/lib/schemas/enums";
import type { Evaluation, Report } from "@/lib/schemas/llm";
import type { Profile } from "@/lib/schemas/profile";

/** Shapes returned by the API (shared by server and client). */
export interface AnswerDTO {
  transcript: string;
  durationSeconds: number;
  score: number;
  skipped: boolean;
  evaluation: Evaluation | null;
}

export interface QuestionDTO {
  id: string;
  order: number;
  text: string;
  spokenIntro: string | null;
  category: Category;
  topic: string;
  difficulty: Difficulty;
  expectedPoints: string[];
  askedAt: string;
  answer: AnswerDTO | null;
}

export interface SessionDTO {
  id: string;
  resumeId: string;
  role: string;
  level: Level;
  interviewType: InterviewType;
  language: Language;
  durationMinutes: number;
  extraMinutes: number;
  elapsedSeconds: number;
  jobDescription: string | null;
  status: SessionStatus;
  startedAt: string | null;
  endedAt: string | null;
  createdAt: string;
  overallScore: number | null;
  report: Report | null;
  questions: QuestionDTO[];
}

export interface ResumeDTO {
  id: string;
  fileName: string;
  profile: Profile;
}

export interface HistoryItemDTO {
  id: string;
  role: string;
  level: Level;
  interviewType: InterviewType;
  language: Language;
  durationMinutes: number;
  extraMinutes: number;
  elapsedSeconds: number;
  status: SessionStatus;
  overallScore: number | null;
  questionCount: number;
  createdAt: string;
}

export interface ApiErrorBody {
  error: string;
  code?: string;
}

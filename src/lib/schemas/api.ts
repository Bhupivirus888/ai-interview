import { z } from "zod";
import { InterviewTypeSchema, LanguageSchema, LevelSchema, MAX_DURATION, MIN_DURATION } from "./enums";
import { ProfileSchema } from "./profile";

export const IdParamSchema = z.object({ id: z.string().min(1).max(64) });

export const UpdateProfileSchema = z.object({ profile: ProfileSchema });

export const CreateSessionSchema = z.object({
  resumeId: z.string().min(1).max(64),
  /** Optional: when left out, the role comes from the parsed resume. */
  role: z.string().trim().min(2).max(120).optional(),
  level: LevelSchema,
  interviewType: InterviewTypeSchema.default("MIXED"),
  language: LanguageSchema,
  durationMinutes: z.number().int().min(MIN_DURATION).max(MAX_DURATION),
  jobDescription: z.string().trim().max(8000).optional().nullable(),
});
export type CreateSessionInput = z.infer<typeof CreateSessionSchema>;

/** Elapsed interview seconds reported by the client timer (excludes pauses / AI thinking). */
const elapsed = z.number().int().min(0).max(MAX_DURATION * 60 * 3);

export const ElapsedSchema = z.object({ elapsedSeconds: elapsed.optional() });

export const NextQuestionInputSchema = z.object({ elapsedSeconds: elapsed });

export const AnswerInputSchema = z.object({
  questionId: z.string().min(1).max(64),
  transcript: z.string().max(20000),
  durationSeconds: z.number().int().min(0).max(60 * 60),
  skipped: z.boolean().default(false),
  elapsedSeconds: elapsed,
});

export const ExtendSchema = z.object({
  minutes: z.number().int().min(1).max(30).default(5),
});

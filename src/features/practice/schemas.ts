import { z } from "zod";
import { DIFFICULTIES } from "./config";

/** Accepts 0–3 or a letter A–D (models vary). */
const answerIndex = z.preprocess((v) => {
  if (typeof v !== "string") return v;
  const t = v.trim().toUpperCase();
  return /^[A-D]$/.test(t) ? t.charCodeAt(0) - 65 : Number(t);
}, z.number().int().min(0).max(3));

export const LlmMcqSchema = z.object({
  question: z.string().trim().min(5),
  options: z.array(z.coerce.string().trim().min(1)).length(4),
  answer: answerIndex,
  explanation: z.string().trim().min(1),
});

/** A batch from the model. Invalid items are dropped instead of failing the whole batch. */
export const LlmBatchSchema = z.object({
  questions: z
    .array(z.unknown())
    .transform((items) =>
      items.flatMap((item) => {
        const r = LlmMcqSchema.safeParse(item);
        return r.success && new Set(r.data.options.map((o) => o.toLowerCase())).size === 4 ? [r.data] : [];
      }),
    )
    .refine((qs) => qs.length > 0, "no valid questions"),
});

export const McqSchema = LlmMcqSchema.extend({ id: z.string() });
export type Mcq = z.infer<typeof McqSchema>;

export const BatchRequestSchema = z.object({
  topic: z.string().trim().min(2, "Enter a topic").max(80),
  difficulty: z.enum(DIFFICULTIES),
  count: z.number().int().min(1).max(10),
  /** Questions already asked, so the next batch does not repeat them. */
  avoid: z.array(z.string().max(300)).max(40).default([]),
});
export type BatchRequest = z.infer<typeof BatchRequestSchema>;

import { z } from "zod";

/** A string array that tolerates LLM quirks: null → [], a single string → [string], blanks removed. */
export const looseStringArray = z.preprocess(
  (v) => (v == null ? [] : typeof v === "string" ? [v] : v),
  z.array(z.coerce.string().trim()).transform((a) => a.filter((s) => s.length > 0)),
);

/** A 0–10 score that accepts numeric strings and clamps out-of-range values. */
export const score10 = z.coerce
  .number()
  .refine((n) => Number.isFinite(n), "score must be a number")
  .transform((n) => Math.round(Math.min(10, Math.max(0, n)) * 10) / 10);

/** Lower-cases a string before matching it against an enum (LLMs vary casing). */
export function caseInsensitiveEnum<T extends readonly [string, ...string[]]>(values: T, upper = false) {
  return z.preprocess(
    (v) => (typeof v === "string" ? (upper ? v.trim().toUpperCase() : v.trim().toLowerCase()) : v),
    z.enum(values),
  );
}

import { BatchRequestSchema } from "@/features/practice/schemas";
import { generateMcqs } from "@/features/practice/server";
import { ok, parseBody, route } from "@/lib/server/api";

/** POST /api/practice/questions: a batch of new MCQs for a topic. Nothing is stored. */
export const POST = route("practice.questions", async (req) => {
  const input = await parseBody(req, BatchRequestSchema);
  const questions = await generateMcqs(input);
  return ok({ questions });
});

import { generateJSON, LLMError } from "@/lib/llm";
import { log } from "@/lib/log";
import { parseResumePrompt } from "@/lib/prompts";
import { detectKind, extractText, looksValid, MAX_RESUME_BYTES } from "@/lib/resume/extract-text";
import { EMPTY_PROFILE, ProfileSchema, type Profile } from "@/lib/schemas/profile";
import { HttpError, ok, route } from "@/lib/server/api";
import { prisma } from "@/lib/server/db";
import { getUserId } from "@/lib/server/user";

export const runtime = "nodejs";

export const POST = route("resume.upload", async (req) => {
  const userId = await getUserId();
  const form = await req.formData().catch(() => {
    throw new HttpError(400, "Expected a multipart form upload", "bad_form");
  });
  const file = form.get("file");
  if (!(file instanceof File)) throw new HttpError(400, "Attach your resume as 'file'", "no_file");
  if (file.size === 0) throw new HttpError(400, "The file is empty", "empty_file");
  if (file.size > MAX_RESUME_BYTES) throw new HttpError(413, "The file is larger than 5 MB", "too_large");

  const kind = detectKind(file.name, file.type);
  if (!kind) throw new HttpError(415, "Please upload a PDF or DOCX file", "bad_type");
  const buf = Buffer.from(await file.arrayBuffer());
  if (!looksValid(kind, buf)) throw new HttpError(415, `This doesn't look like a valid ${kind.toUpperCase()} file`, "bad_type");

  let rawText: string;
  try {
    rawText = await extractText(kind, buf);
  } catch (err) {
    log.warn("resume.extract_failed", { kind, error: (err as Error).message });
    throw new HttpError(422, "We couldn't read this file. Try saving it again as PDF or DOCX.", "unreadable");
  }
  if (rawText.length < 80) {
    throw new HttpError(422, "We couldn't find text in this resume (is it a scanned image?). Please upload a text-based PDF or DOCX.", "no_text");
  }

  let profile: Profile = EMPTY_PROFILE;
  let warning: string | undefined;
  try {
    profile = await generateJSON(parseResumePrompt(rawText), ProfileSchema, { timeoutMs: 30_000, label: "parse_resume", temperature: 0.1 });
  } catch (err) {
    if (err instanceof LLMError && err.kind === "config") throw err;
    warning = "The AI couldn't read your resume details automatically. Please fill them in below.";
    log.warn("resume.parse_failed", { error: (err as Error).message });
  }

  const resume = await prisma.resume.create({
    data: { userId, fileName: file.name.slice(0, 200), rawText, profileJson: JSON.stringify(profile) },
  });
  log.info("resume.uploaded", { resumeId: resume.id, kind, chars: rawText.length });
  return ok({ id: resume.id, fileName: resume.fileName, profile, warning }, 201);
});

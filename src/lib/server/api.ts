import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import { LLMError } from "@/lib/llm";
import { log } from "@/lib/log";
import { IdParamSchema } from "@/lib/schemas/api";

export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly code?: string,
  ) {
    super(message);
  }
}

export const notFound = (what = "Not found") => new HttpError(404, what, "not_found");

export function ok<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export async function parseBody<T>(req: Request, schema: z.ZodType<T>): Promise<T> {
  let body: unknown = {};
  const text = await req.text();
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      throw new HttpError(400, "Request body must be valid JSON", "bad_json");
    }
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const msg = parsed.error.issues.map((i) => `${i.path.join(".") || "body"}: ${i.message}`).join("; ");
    throw new HttpError(400, msg, "validation_error");
  }
  return parsed.data;
}

export async function getId(ctx: { params: Promise<{ id: string }> }): Promise<string> {
  const parsed = IdParamSchema.safeParse(await ctx.params);
  if (!parsed.success) throw new HttpError(400, "Invalid id", "bad_id");
  return parsed.data.id;
}

function toResponse(err: unknown, route: string) {
  if (err instanceof HttpError) return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
  if (err instanceof LLMError) {
    log.error("llm.failed", { route, kind: err.kind, error: err.message });
    const status = err.kind === "config" ? 503 : err.kind === "timeout" ? 504 : 502;
    const message =
      err.kind === "config"
        ? err.message
        : err.kind === "timeout"
          ? "The AI is taking longer than usual. Please try again."
          : "The AI service had a problem. Please try again.";
    return NextResponse.json({ error: message, code: `llm_${err.kind}` }, { status });
  }
  log.error("api.unhandled", { route, error: (err as Error)?.message });
  return NextResponse.json({ error: "Something went wrong. Please try again.", code: "internal" }, { status: 500 });
}

type Handler<C> = (req: Request, ctx: C) => Promise<Response>;

/** Wraps a route handler with consistent JSON error responses. */
export function route<C = unknown>(name: string, handler: Handler<C>): Handler<C> {
  return async (req, ctx) => {
    try {
      return await handler(req, ctx);
    } catch (err) {
      return toResponse(err, name);
    }
  };
}

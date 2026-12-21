/**
 * Minimal structured logger. Callers must pass only ids, counts and error messages:
 * never resume text, transcripts, profile data or prompts.
 */
type Fields = Record<string, unknown>;

const SENSITIVE_KEYS = /transcript|resume|rawtext|profile|prompt|email|phone|name|text/i;

function scrub(fields: Fields = {}): Fields {
  const out: Fields = {};
  for (const [k, v] of Object.entries(fields)) {
    if (k === "label" || k === "error" || k === "problem") out[k] = v;
    else out[k] = SENSITIVE_KEYS.test(k) ? "[redacted]" : v;
  }
  return out;
}

function write(level: "info" | "warn" | "error", event: string, fields?: Fields) {
  if (process.env.NODE_ENV === "test") return;
  const line = JSON.stringify({ t: new Date().toISOString(), level, event, ...scrub(fields) });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.info(line);
}

export const log = {
  info: (event: string, fields?: Fields) => write("info", event, fields),
  warn: (event: string, fields?: Fields) => write("warn", event, fields),
  error: (event: string, fields?: Fields) => write("error", event, fields),
};

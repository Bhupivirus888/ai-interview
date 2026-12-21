/** Extracts the first JSON object/array from model text (handles ```json fences and chatter). */
export function extractJSON(text: string): unknown {
  const trimmed = text.trim();
  // Plain JSON first: its strings may themselves contain ``` (e.g. code in a question).
  try {
    return JSON.parse(trimmed);
  } catch {
    // fall through to fenced / chatty output
  }
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)```\s*$/i) ?? trimmed.match(/```json\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.search(/[{[]/);
    const end = Math.max(candidate.lastIndexOf("}"), candidate.lastIndexOf("]"));
    if (start >= 0 && end > start) return JSON.parse(candidate.slice(start, end + 1));
    throw new SyntaxError("No JSON object found in model output");
  }
}

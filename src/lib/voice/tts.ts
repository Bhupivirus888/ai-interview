/**
 * speechSynthesis helpers. Long text is split into sentences because Chrome silently stops
 * utterances after ~15 s, and utterances are kept referenced so `onend` reliably fires.
 */
export interface SpeakOptions {
  voice?: SpeechSynthesisVoice;
  lang: string;
  rate: number;
}

export function splitForSpeech(text: string, maxLen = 180): string[] {
  const sentences = text.replace(/\s+/g, " ").trim().match(/[^.!?।]+[.!?।]*\s*/g) ?? [];
  const chunks: string[] = [];
  let current = "";
  for (const s of sentences) {
    if ((current + s).length > maxLen && current) {
      chunks.push(current.trim());
      current = "";
    }
    if (s.length > maxLen) {
      for (const part of s.split(/,\s*/)) chunks.push(part.trim());
    } else current += s;
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks.filter(Boolean);
}

const live = new Set<SpeechSynthesisUtterance>();

/** Speaks one chunk; resolves when finished, cancelled or stuck (safety timeout). */
export function speakChunk(text: string, opts: SpeakOptions): Promise<void> {
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    if (opts.voice) u.voice = opts.voice;
    u.lang = opts.voice?.lang ?? opts.lang;
    u.rate = opts.rate;
    live.add(u);
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(safety);
      live.delete(u);
      resolve();
    };
    // Rough upper bound for how long the chunk can take to say.
    const safety = setTimeout(finish, Math.max(5000, (text.length * 110) / opts.rate) + 4000);
    u.onend = finish;
    u.onerror = finish;
    window.speechSynthesis.speak(u);
  });
}

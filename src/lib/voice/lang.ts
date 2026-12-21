import type { Language } from "@/lib/schemas/enums";

export type HinglishRecognitionLang = "en-IN" | "hi-IN";

/** English → en-IN, Hindi → hi-IN, Hinglish → en-IN by default (Roman-script answers transcribe best). */
export function recognitionLang(language: Language, hinglishPref: HinglishRecognitionLang = "en-IN"): string {
  if (language === "HINDI") return "hi-IN";
  if (language === "HINGLISH") return hinglishPref;
  return "en-IN";
}

export function defaultSpeechLang(language: Language): string {
  return language === "HINDI" ? "hi-IN" : "en-IN";
}

/** Score how well a TTS voice suits a language mode (higher is better, 0 = unsuitable). */
export function voiceScore(voice: { lang: string; name: string; localService?: boolean }, language: Language): number {
  const lang = voice.lang.toLowerCase().replace("_", "-");
  const google = /google/i.test(voice.name) ? 1 : 0;
  if (language === "HINDI") return lang.startsWith("hi") ? 10 + google : 0;
  if (language === "HINGLISH") {
    if (lang === "en-in") return 10 + google;
    if (lang.startsWith("hi")) return 9 + google;
    return lang.startsWith("en") ? 3 : 0;
  }
  if (lang === "en-in") return 10 + google;
  if (lang === "en-gb" || lang === "en-us") return 8 + google;
  return lang.startsWith("en") ? 6 : 0;
}

export const TEST_PHRASES: Record<Language, string> = {
  ENGLISH: "Hello! I'm your interviewer today. Let's begin when you're ready.",
  HINDI: "नमस्ते! मैं आज आपका इंटरव्यू लूँगा। जब आप तैयार हों, हम शुरू करेंगे।",
  HINGLISH: "Hello! Main aaj aapka interviewer hoon. Jab aap ready ho, hum start karte hain.",
};

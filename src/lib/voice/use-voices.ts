"use client";
import { useEffect, useMemo, useState } from "react";
import type { Language } from "@/lib/schemas/enums";
import { voiceScore } from "./lang";
import { isTtsSupported } from "./speech-types";

/** Browser TTS voices (they load asynchronously in Chrome). */
export function useVoices(): SpeechSynthesisVoice[] {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  useEffect(() => {
    if (!isTtsSupported()) return;
    const synth = window.speechSynthesis;
    const load = () => setVoices(synth.getVoices());
    load();
    synth.addEventListener("voiceschanged", load);
    return () => synth.removeEventListener("voiceschanged", load);
  }, []);
  return voices;
}

/** Voices suitable for a language mode, best first. Falls back to all voices if none match. */
export function useLanguageVoices(language: Language): SpeechSynthesisVoice[] {
  const voices = useVoices();
  return useMemo(() => {
    const scored = voices
      .map((v) => ({ v, s: voiceScore(v, language) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s || a.v.name.localeCompare(b.v.name))
      .map((x) => x.v);
    return scored.length ? scored : voices;
  }, [voices, language]);
}

export function findVoice(voices: SpeechSynthesisVoice[], uri: string | null | undefined): SpeechSynthesisVoice | undefined {
  return (uri ? voices.find((v) => v.voiceURI === uri) : undefined) ?? voices[0];
}

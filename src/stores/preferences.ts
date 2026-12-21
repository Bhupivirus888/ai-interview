"use client";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Language } from "@/lib/schemas/enums";
import type { HinglishRecognitionLang } from "@/lib/voice/lang";

export type InputMode = "voice" | "text";

interface PreferencesState {
  /** Preferred TTS voice per language mode (voiceURI). */
  voiceByLanguage: Partial<Record<Language, string>>;
  rate: number;
  inputMode: InputMode;
  /** Read questions and feedback aloud. */
  readAloud: boolean;
  hinglishRecognitionLang: HinglishRecognitionLang;
  setVoice: (language: Language, uri: string) => void;
  setRate: (rate: number) => void;
  setInputMode: (mode: InputMode) => void;
  setReadAloud: (on: boolean) => void;
  setHinglishRecognitionLang: (lang: HinglishRecognitionLang) => void;
}

export const usePreferences = create<PreferencesState>()(
  persist(
    (set) => ({
      voiceByLanguage: {},
      rate: 1,
      inputMode: "voice",
      readAloud: true,
      hinglishRecognitionLang: "en-IN",
      setVoice: (language, uri) => set((s) => ({ voiceByLanguage: { ...s.voiceByLanguage, [language]: uri } })),
      setRate: (rate) => set({ rate: Math.min(1.3, Math.max(0.8, rate)) }),
      setInputMode: (inputMode) => set({ inputMode }),
      setReadAloud: (readAloud) => set({ readAloud }),
      setHinglishRecognitionLang: (hinglishRecognitionLang) => set({ hinglishRecognitionLang }),
    }),
    { name: "interviewai-preferences", storage: createJSONStorage(() => localStorage) },
  ),
);

"use client";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Language, Level } from "@/lib/schemas/enums";
import type { Profile } from "@/lib/schemas/profile";

export type DurationPreset = 10 | 30 | 60 | "custom";

export interface InterviewSettings {
  level: Level;
  durationPreset: DurationPreset;
  customMinutes: number;
  language: Language;
}

interface SetupState {
  step: 0 | 1 | 2;
  resume: { id: string; fileName: string } | null;
  profile: Profile | null;
  jobDescription: string;
  settings: InterviewSettings;
  setStep: (step: 0 | 1 | 2) => void;
  setResume: (resume: { id: string; fileName: string }, profile: Profile) => void;
  setJobDescription: (jd: string) => void;
  updateSettings: (patch: Partial<InterviewSettings>) => void;
  reset: () => void;
}

const DEFAULT_SETTINGS: InterviewSettings = {
  level: "JUNIOR",
  durationPreset: 10,
  customMinutes: 20,
  language: "ENGLISH",
};

export function levelFromYears(years: number): Level {
  if (years < 1) return "FRESHER";
  if (years < 3) return "JUNIOR";
  if (years < 6) return "MID";
  return "SENIOR";
}

export function durationMinutes(s: InterviewSettings): number {
  return s.durationPreset === "custom" ? s.customMinutes : s.durationPreset;
}

export const useSetup = create<SetupState>()(
  persist(
    (set) => ({
      step: 0,
      resume: null,
      profile: null,
      jobDescription: "",
      settings: DEFAULT_SETTINGS,
      setStep: (step) => set({ step }),
      setResume: (resume, profile) =>
        set((s) => ({
          resume,
          profile,
          settings: {
            ...s.settings,
            level: profile.totalExperienceYears ? levelFromYears(profile.totalExperienceYears) : s.settings.level,
          },
        })),
      setJobDescription: (jobDescription) => set({ jobDescription }),
      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
      reset: () => set({ step: 0, resume: null, profile: null, jobDescription: "", settings: DEFAULT_SETTINGS }),
    }),
    { name: "interviewai-setup", storage: createJSONStorage(() => sessionStorage) },
  ),
);

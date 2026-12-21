"use client";
import { Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import type { Language } from "@/lib/schemas/enums";
import { defaultSpeechLang, TEST_PHRASES } from "@/lib/voice/lang";
import { speakChunk } from "@/lib/voice/tts";
import { isTtsSupported } from "@/lib/voice/speech-types";
import { findVoice, useLanguageVoices } from "@/lib/voice/use-voices";
import { usePreferences } from "@/stores/preferences";

const selectClass =
  "h-10 w-full rounded-md border border-input bg-card px-3 text-sm shadow-xs focus-visible:outline-2 focus-visible:outline-ring";

export function VoiceSettings({ language }: { language: Language }) {
  const voices = useLanguageVoices(language);
  const { voiceByLanguage, rate, readAloud, hinglishRecognitionLang, setVoice, setRate, setReadAloud, setHinglishRecognitionLang } =
    usePreferences();
  const selected = findVoice(voices, voiceByLanguage[language]);
  const ttsSupported = typeof window !== "undefined" && isTtsSupported();

  const test = () => {
    window.speechSynthesis.cancel();
    void speakChunk(TEST_PHRASES[language], { voice: selected, lang: defaultSpeechLang(language), rate });
  };

  if (!ttsSupported) {
    return <p className="text-sm text-muted-foreground">Your browser can&apos;t speak text aloud. Questions will appear on screen only.</p>;
  }

  return (
    <div className="space-y-4">
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="size-4 accent-[var(--primary)]" checked={readAloud} onChange={(e) => setReadAloud(e.target.checked)} />
        Read questions and feedback aloud
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="voice">Interviewer voice</Label>
          <select id="voice" className={selectClass} value={selected?.voiceURI ?? ""} onChange={(e) => setVoice(language, e.target.value)}>
            {voices.length === 0 && <option value="">Loading voices…</option>}
            {voices.map((v) => (
              <option key={v.voiceURI} value={v.voiceURI}>
                {v.name} ({v.lang})
              </option>
            ))}
          </select>
          {language !== "ENGLISH" && voices.every((v) => !v.lang.toLowerCase().startsWith("hi")) && voices.length > 0 && (
            <p className="text-xs text-muted-foreground">No Hindi voice found on this device. Chrome usually includes &ldquo;Google हिन्दी&rdquo;.</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label id="rate-label">Speaking speed: {rate.toFixed(2)}x</Label>
          <Slider aria-labelledby="rate-label" aria-label="Speaking speed" min={0.8} max={1.3} step={0.05} value={[rate]} onValueChange={([v]) => setRate(v)} className="pt-3" />
        </div>
      </div>

      {language === "HINGLISH" && (
        <div className="space-y-1.5">
          <Label htmlFor="hinglish-stt">Speech recognition for Hinglish</Label>
          <select
            id="hinglish-stt"
            className={selectClass}
            value={hinglishRecognitionLang}
            onChange={(e) => setHinglishRecognitionLang(e.target.value as "en-IN" | "hi-IN")}
          >
            <option value="en-IN">English (India): best for Hinglish in Roman script</option>
            <option value="hi-IN">Hindi (India): transcribes in Devanagari</option>
          </select>
        </div>
      )}

      <Button variant="outline" onClick={test}>
        <Volume2 /> Test voice
      </Button>
    </div>
  );
}

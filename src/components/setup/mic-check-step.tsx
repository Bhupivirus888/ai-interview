"use client";
import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Keyboard, Mic, MicOff, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Segmented } from "@/components/ui/segmented";
import { recognitionLang } from "@/lib/voice/lang";
import { useMicLevel } from "@/lib/voice/use-mic-level";
import { isSttSupported } from "@/lib/voice/speech-types";
import { useSpeech } from "@/lib/voice/use-speech";
import { usePreferences } from "@/stores/preferences";
import { useSetup } from "@/stores/setup";

export const UNSUPPORTED_MESSAGE = "Please use Google Chrome or Microsoft Edge for voice mode";

const ERROR_TEXT: Record<string, string> = {
  "not-allowed": "Microphone access was blocked. Allow it from the lock icon in the address bar, then try again.",
  "service-not-allowed": "Speech recognition is blocked in this browser. Try Chrome or Edge.",
  "audio-capture": "No microphone was found. Plug one in and try again.",
  network: "Speech recognition needs an internet connection.",
  "language-not-supported": "This language isn't supported for speech recognition in your browser.",
};

function LevelMeter({ level }: { level: number }) {
  const bars = 20;
  const active = Math.round(level * bars);
  return (
    <div className="flex h-8 items-end gap-1" role="meter" aria-label="Microphone level" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(level * 100)}>
      {Array.from({ length: bars }, (_, i) => (
        <span
          key={i}
          className={i < active ? "w-2 rounded-sm bg-primary transition-all" : "w-2 rounded-sm bg-muted transition-all"}
          style={{ height: `${30 + (i / bars) * 70}%` }}
        />
      ))}
    </div>
  );
}

export function MicCheckStep() {
  const language = useSetup((s) => s.settings.language);
  const { inputMode, setInputMode, hinglishRecognitionLang } = usePreferences();
  const speech = useSpeech(recognitionLang(language, hinglishRecognitionLang));
  const mic = useMicLevel();
  const [testing, setTesting] = useState(false);
  const { stt } = speech.support;
  const { stopListening } = speech;

  // Without speech recognition, text mode is the only option.
  useEffect(() => {
    if (inputMode === "voice" && !isSttSupported()) setInputMode("text");
  }, [inputMode, setInputMode]);

  useEffect(() => {
    if (!speech.listening && testing && speech.error) setTesting(false);
  }, [speech.listening, speech.error, testing]);

  const toggleTest = () => {
    if (testing) {
      stopListening();
      setTesting(false);
    } else {
      speech.resetTranscript();
      speech.startListening();
      setTesting(true);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>How will you answer?</CardTitle>
          <CardDescription>You can switch between voice and typing at any time during the interview.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!stt && (
            <div role="alert" className="flex gap-3 rounded-lg border border-score-mid/40 bg-score-mid/10 p-3 text-sm">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-score-mid" />
              <div>
                <p className="font-medium">{UNSUPPORTED_MESSAGE}</p>
                <p className="text-muted-foreground">Your browser doesn&apos;t support speech recognition. You can still practise in text mode by typing your answers.</p>
              </div>
            </div>
          )}
          <Segmented
            label="Answer mode"
            value={inputMode}
            onChange={setInputMode}
            options={[
              ...(stt ? [{ value: "voice" as const, label: "Voice", hint: "Speak your answers" }] : []),
              { value: "text" as const, label: "Text", hint: "Type your answers" },
            ]}
          />
        </CardContent>
      </Card>

      {stt && inputMode === "voice" && (
        <Card>
          <CardHeader>
            <CardTitle>Microphone check</CardTitle>
            <CardDescription>Allow the microphone, then say a sentence to check that we hear you.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex flex-wrap items-center gap-4">
              {mic.permission === "granted" ? (
                <Button variant="outline" onClick={mic.stop}>
                  <MicOff /> Stop meter
                </Button>
              ) : (
                <Button onClick={() => void mic.start()}>
                  <Mic /> Allow microphone
                </Button>
              )}
              <LevelMeter level={mic.level} />
            </div>
            {mic.permission === "denied" && <p role="alert" className="text-sm text-destructive">{ERROR_TEXT["not-allowed"]}</p>}
            {mic.permission === "unavailable" && <p role="alert" className="text-sm text-destructive">{ERROR_TEXT["audio-capture"]}</p>}

            <div className="space-y-2">
              <Button variant={testing ? "secondary" : "outline"} onClick={toggleTest}>
                {testing ? <Square /> : <Mic />}
                {testing ? "Stop test" : "Say a test sentence"}
              </Button>
              <div aria-live="polite" className="min-h-16 rounded-lg border bg-muted/40 p-3 text-sm">
                {speech.finalText || speech.interimText ? (
                  <p>
                    {speech.finalText} <span className="text-muted-foreground">{speech.interimText}</span>
                  </p>
                ) : (
                  <p className="text-muted-foreground">{testing ? "Listening… say something like “I am ready for my interview.”" : "Your words will appear here."}</p>
                )}
              </div>
              {speech.finalText && (
                <p className="flex items-center gap-1.5 text-sm text-score-high">
                  <CheckCircle2 className="size-4" /> We can hear you. You&apos;re ready.
                </p>
              )}
              {speech.error && ERROR_TEXT[speech.error] && <p role="alert" className="text-sm text-destructive">{ERROR_TEXT[speech.error]}</p>}
            </div>
          </CardContent>
        </Card>
      )}

      {inputMode === "text" && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Keyboard className="size-4" /> Text mode: questions are shown on screen (and read aloud if enabled), and you type your answers.
        </p>
      )}
    </div>
  );
}

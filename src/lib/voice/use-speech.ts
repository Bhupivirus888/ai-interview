"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { getRecognitionCtor, isSttSupported, isTtsSupported, type SpeechRecognitionLike } from "./speech-types";
import { speakChunk, splitForSpeech, type SpeakOptions } from "./tts";

/** Recognition errors after which we stop trying (user must act). */
const FATAL_ERRORS = new Set(["not-allowed", "service-not-allowed", "audio-capture", "language-not-supported"]);
const MAX_RESTARTS_PER_WINDOW = 6;
const RESTART_WINDOW_MS = 8000;

const join = (a: string, b: string) => [a.trim(), b.trim()].filter(Boolean).join(" ");

export interface SpeechSupport {
  tts: boolean;
  stt: boolean;
}

/**
 * Wraps speechSynthesis + SpeechRecognition with one rule above all: never listen while
 * the AI is speaking. Recognition is aborted before speaking and restarted only after
 * the last utterance ends. Chrome ends recognition on its own after silence or ~60 s;
 * while we still want to listen, it is restarted and keeps appending to the same transcript.
 */
export function useSpeech(recognitionLang: string) {
  const [support, setSupport] = useState<SpeechSupport>({ tts: false, stt: false });
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [finalText, setFinalText] = useState("");
  const [interimText, setInterimText] = useState("");
  const [error, setError] = useState<string | null>(null);

  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const wantListenRef = useRef(false);
  const speakingRef = useRef(false);
  const speakTokenRef = useRef(0);
  const finalRef = useRef("");
  const interimRef = useRef("");
  const lastSpeechAtRef = useRef(0);
  const restartsRef = useRef<number[]>([]);
  const restartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const langRef = useRef(recognitionLang);

  useEffect(() => {
    setSupport({ tts: isTtsSupported(), stt: isSttSupported() });
  }, []);

  const commitInterim = useCallback(() => {
    if (!interimRef.current) return;
    finalRef.current = join(finalRef.current, interimRef.current);
    interimRef.current = "";
    setFinalText(finalRef.current);
    setInterimText("");
  }, []);

  /** Stops recognition immediately, keeping what was heard so far, ignoring anything after. */
  const abortRecognition = useCallback(() => {
    if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
    restartTimerRef.current = null;
    const rec = recRef.current;
    recRef.current = null;
    if (rec) {
      rec.onresult = null;
      rec.onend = null;
      rec.onerror = null;
      try {
        rec.abort();
      } catch {
        /* already stopped */
      }
    }
    commitInterim();
    setListening(false);
  }, [commitInterim]);

  const startRecognition = useCallback(() => {
    if (recRef.current || speakingRef.current || !wantListenRef.current) return;
    const Ctor = getRecognitionCtor();
    if (!Ctor) return;

    const rec = new Ctor();
    rec.lang = langRef.current;
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const result = e.results[i];
        const text = result[0]?.transcript ?? "";
        if (result.isFinal) finalRef.current = join(finalRef.current, text);
        else interim += text;
      }
      interimRef.current = interim.trim();
      lastSpeechAtRef.current = Date.now();
      setFinalText(finalRef.current);
      setInterimText(interimRef.current);
    };

    rec.onerror = (e) => {
      if (FATAL_ERRORS.has(e.error)) {
        wantListenRef.current = false;
        setError(e.error);
      } else if (e.error === "network") {
        setError("network");
      }
      // "no-speech" and "aborted" are normal: onend will restart if needed.
    };

    rec.onend = () => {
      if (recRef.current === rec) recRef.current = null;
      commitInterim();
      setListening(false);
      if (!wantListenRef.current || speakingRef.current) return;
      const now = Date.now();
      restartsRef.current = restartsRef.current.filter((t) => now - t < RESTART_WINDOW_MS);
      if (restartsRef.current.length >= MAX_RESTARTS_PER_WINDOW) {
        wantListenRef.current = false;
        setError("restart-loop");
        return;
      }
      restartsRef.current.push(now);
      restartTimerRef.current = setTimeout(startRecognition, 250);
    };

    try {
      rec.start();
      recRef.current = rec;
      setListening(true);
    } catch {
      // start() throws if a previous instance hasn't fully stopped; retry shortly.
      restartTimerRef.current = setTimeout(startRecognition, 400);
    }
  }, [commitInterim]);

  /** Cancels any speech in progress. Pending speak() calls resolve with `false`. */
  const cancelSpeech = useCallback(() => {
    speakTokenRef.current++;
    if (isTtsSupported()) window.speechSynthesis.cancel();
    speakingRef.current = false;
    setSpeaking(false);
  }, []);

  /**
   * Speaks text. Recognition is stopped first and restarted (if wanted) only once speech ends.
   * Resolves `true` when finished, `false` if it was cancelled.
   */
  const speak = useCallback(
    async (text: string, opts: SpeakOptions): Promise<boolean> => {
      if (!isTtsSupported() || !text.trim()) return true;
      const token = ++speakTokenRef.current;
      const wasSpeaking = speakingRef.current || window.speechSynthesis.speaking;
      speakingRef.current = true;
      setSpeaking(true);
      abortRecognition();
      window.speechSynthesis.cancel();
      // Chrome can drop an utterance queued right after cancel().
      if (wasSpeaking) await new Promise((r) => setTimeout(r, 80));
      for (const chunk of splitForSpeech(text)) {
        if (token !== speakTokenRef.current) return false;
        await speakChunk(chunk, opts);
      }
      if (token !== speakTokenRef.current) return false;
      speakingRef.current = false;
      setSpeaking(false);
      // Equivalent of starting recognition in the last utterance's onend.
      if (wantListenRef.current) startRecognition();
      return true;
    },
    [abortRecognition, startRecognition],
  );

  const startListening = useCallback(() => {
    wantListenRef.current = true;
    restartsRef.current = [];
    setError(null);
    lastSpeechAtRef.current = 0;
    if (!speakingRef.current) startRecognition();
  }, [startRecognition]);

  /** Stops listening and returns everything heard (final + pending interim text). */
  const stopListening = useCallback((): string => {
    wantListenRef.current = false;
    abortRecognition();
    return finalRef.current;
  }, [abortRecognition]);

  const resetTranscript = useCallback(() => {
    finalRef.current = "";
    interimRef.current = "";
    lastSpeechAtRef.current = 0;
    setFinalText("");
    setInterimText("");
  }, []);

  const getTranscript = useCallback(() => join(finalRef.current, interimRef.current), []);
  const getLastSpeechAt = useCallback(() => lastSpeechAtRef.current, []);
  /** Treat "now" as recent speech (e.g. user pressed "Keep talking"). */
  const markActivity = useCallback(() => {
    lastSpeechAtRef.current = Date.now();
  }, []);

  const cancelAll = useCallback(() => {
    wantListenRef.current = false;
    abortRecognition();
    cancelSpeech();
  }, [abortRecognition, cancelSpeech]);

  // Apply a language change to an active recognition session.
  useEffect(() => {
    langRef.current = recognitionLang;
    if (recRef.current && wantListenRef.current) {
      abortRecognition();
      startRecognition();
    }
  }, [recognitionLang, abortRecognition, startRecognition]);

  // Never leave the mic or speech running after leaving the page.
  useEffect(() => {
    const onHide = () => cancelAll();
    window.addEventListener("pagehide", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      cancelAll();
    };
  }, [cancelAll]);

  return {
    support,
    speaking,
    listening,
    finalText,
    interimText,
    error,
    speak,
    cancelSpeech,
    startListening,
    stopListening,
    resetTranscript,
    getTranscript,
    getLastSpeechAt,
    markActivity,
    cancelAll,
  };
}

export type SpeechController = ReturnType<typeof useSpeech>;

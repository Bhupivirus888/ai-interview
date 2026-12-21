"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { api } from "@/lib/client/api";
import type { AnswerDTO, QuestionDTO, SessionDTO } from "@/lib/types";
import { defaultSpeechLang, recognitionLang } from "@/lib/voice/lang";
import { useSpeech } from "@/lib/voice/use-speech";
import { findVoice, useLanguageVoices } from "@/lib/voice/use-voices";
import { usePreferences, type InputMode } from "@/stores/preferences";
import { timerShouldRun } from "./machine";
import { PHRASES } from "./phrases";
import { useInterviewStore } from "./store";
import { useAnswerDetection } from "./use-answer-detection";
import { useOnce, usePrefetch } from "./use-async-helpers";
import { useInterviewTimer } from "./use-interview-timer";
import { useOvertime } from "./use-overtime";
import { useSessionControls } from "./use-session-controls";

const FEEDBACK_PAUSE_MS = 1500;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const join = (a: string, b: string) => [a.trim(), b.trim()].filter(Boolean).join(" ");
const lastQuestion = () => useInterviewStore.getState().questions.at(-1);
const currentPhase = () => useInterviewStore.getState().machine.phase;

type NextQuestionResult = { done: true } | { done: false; question: QuestionDTO };

/**
 * Orchestrates the live interview: reacts to state-machine phases with side effects
 * (API calls, speech, listening) and exposes the user actions for the UI.
 */
export function useSessionMachine(sessionId: string) {
  const router = useRouter();
  const { machine, session, questions, error, dispatch, setError } = useInterviewStore();
  const prefs = usePreferences();
  const language = session?.language ?? "ENGLISH";
  const speech = useSpeech(recognitionLang(language, prefs.hinglishRecognitionLang));
  const { speak, cancelSpeech, cancelAll, startListening, stopListening, resetTranscript, getTranscript, markActivity } = speech;
  const voices = useLanguageVoices(language);
  const voice = findVoice(voices, prefs.voiceByLanguage[language]);
  const inputMode: InputMode = prefs.inputMode === "voice" && speech.support.stt ? "voice" : "text";
  const readAloud = prefs.readAloud && speech.support.tts;

  const [loadError, setLoadError] = useState<string | null>(null);
  const [textDraft, setTextDraft] = useState("");
  const textDraftRef = useRef("");
  const once = useOnce();
  /** The next question, requested while feedback is shown so it is ready sooner. */
  const prefetch = usePrefetch<NextQuestionResult>();
  const skipRef = useRef(false);
  const answerStartRef = useRef<{ id: string; at: number } | null>(null);
  const feedbackSpokenRef = useRef<string | null>(null);
  const cfgRef = useRef({ voice, rate: prefs.rate, readAloud, inputMode, language });
  useEffect(() => {
    cfgRef.current = { voice, rate: prefs.rate, readAloud, inputMode, language };
  });

  const updateDraft = useCallback((v: string) => {
    textDraftRef.current = v;
    setTextDraft(v);
  }, []);

  /** Speaks if read-aloud is on. Resolves false if the speech was cancelled. */
  const say = useCallback(
    (text: string | null | undefined) => {
      const c = cfgRef.current;
      if (!c.readAloud || !text) return Promise.resolve(true);
      return speak(text, { voice: c.voice, rate: c.rate, lang: defaultSpeechLang(c.language) });
    },
    [speak],
  );

  const ot = useOvertime({
    phase: machine.phase,
    hasAnswerText: () => join(getTranscript(), textDraftRef.current).length > 0,
    submit: () => submitRef.current(false),
  });

  const timer = useInterviewTimer({
    durationMinutes: session?.durationMinutes ?? 10,
    extraMinutes: session?.extraMinutes ?? 0,
    initialElapsedSeconds: session?.elapsedSeconds ?? 0,
    running: timerShouldRun(machine),
    onExpire: ot.onExpire,
  });
  const { hydrate, getElapsedSeconds, getRemainingMs } = timer;

  // ── Load (or restore after refresh) ───────────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    useInterviewStore.getState().reset();
    api<SessionDTO>(`/api/session/${sessionId}`)
      .then((s) => {
        if (cancelled) return;
        if (s.status === "COMPLETED" || s.status === "ABANDONED") return router.replace(`/report/${s.id}`);
        useInterviewStore.getState().load(s);
        hydrate(s.elapsedSeconds);
      })
      .catch((err: Error) => !cancelled && setLoadError(err.message));
    return () => {
      cancelled = true;
    };
  }, [sessionId, hydrate, router]);

  // ── Phase handlers ─────────────────────────────────────────────────────────
  const requestQuestion = () =>
    api<NextQuestionResult>(`/api/session/${sessionId}/next-question`, {
      method: "POST",
      json: { elapsedSeconds: getElapsedSeconds() },
      timeoutMs: 75_000,
    });

  const generateQuestion = () => {
    const index = useInterviewStore.getState().questions.length;
    return once(`q-${index}`, async () => {
      setError(null);
      try {
        const res = await (prefetch.take(index) ?? requestQuestion());
        if (res.done) return dispatch({ type: "END" });
        useInterviewStore.getState().addQuestion(res.question);
        dispatch({ type: "QUESTION_READY" });
      } catch (err) {
        setError({ message: (err as Error).message, retry: "question" });
      }
    });
  };

  const speakQuestion = async () => {
    const q = lastQuestion();
    if (!q) return;
    if (answerStartRef.current?.id !== q.id) {
      resetTranscript();
      updateDraft("");
      detection.resetForQuestion();
    }
    const done = await say(join(q.spokenIntro ?? "", q.text));
    if (done && currentPhase() === "SPEAKING_QUESTION") dispatch({ type: "SPEECH_DONE" });
  };

  const beginListening = () => {
    const q = lastQuestion();
    if (q && answerStartRef.current?.id !== q.id) answerStartRef.current = { id: q.id, at: Date.now() };
    if (cfgRef.current.inputMode === "voice") startListening();
  };

  const evaluate = () => {
    const q = lastQuestion();
    if (!q) return;
    return once(`a-${q.id}`, async () => {
      setError(null);
      const started = answerStartRef.current?.id === q.id ? answerStartRef.current.at : Date.now();
      try {
        const { answer } = await api<{ answer: AnswerDTO }>(`/api/session/${sessionId}/answer`, {
          method: "POST",
          json: {
            questionId: q.id,
            transcript: useInterviewStore.getState().pendingTranscript,
            durationSeconds: Math.round((Date.now() - started) / 1000),
            skipped: skipRef.current,
            elapsedSeconds: getElapsedSeconds(),
          },
          timeoutMs: 90_000,
        });
        skipRef.current = false;
        useInterviewStore.getState().setAnswer(q.id, answer);
        dispatch({ type: "EVALUATED" });
      } catch (err) {
        setError({ message: (err as Error).message, retry: "answer" });
      }
    });
  };

  const showFeedback = async () => {
    const q = lastQuestion();
    if (!q?.answer) return;
    const index = useInterviewStore.getState().questions.length;
    if (!prefetch.has(index) && !ot.isTimeUp() && getRemainingMs() > 0) prefetch.start(index, requestQuestion);
    if (feedbackSpokenRef.current !== q.id) {
      if (!(await say(q.answer.evaluation?.spokenFeedback))) return;
      feedbackSpokenRef.current = q.id;
    }
    await sleep(cfgRef.current.readAloud ? FEEDBACK_PAUSE_MS : FEEDBACK_PAUSE_MS * 2);
    if (currentPhase() !== "SHOWING_FEEDBACK") return;
    dispatch({ type: "FEEDBACK_DONE", timeLeft: !ot.isTimeUp() && getRemainingMs() > 0 });
  };

  const finish = () =>
    once("end", async () => {
      cancelAll();
      ot.clear(false);
      setError(null);
      const [, result] = await Promise.allSettled([
        say(PHRASES[cfgRef.current.language].closing),
        api(`/api/session/${sessionId}/end`, { method: "POST", json: { elapsedSeconds: getElapsedSeconds() }, timeoutMs: 120_000 }),
      ]);
      if (result.status === "rejected") toast.error("We couldn't finish generating your report. You can retry on the next page.");
      dispatch({ type: "COMPLETE" });
      const target = `/report/${sessionId}`;
      router.push(target);
      // Client navigation is occasionally dropped; fall back to a full page load.
      setTimeout(() => {
        if (!window.location.pathname.startsWith(target)) window.location.assign(target);
      }, 2500);
    });

  const handlersRef = useRef({ generateQuestion, speakQuestion, beginListening, evaluate, showFeedback, finish });
  useEffect(() => {
    handlersRef.current = { generateQuestion, speakQuestion, beginListening, evaluate, showFeedback, finish };
  });

  const phase = machine.phase;
  const loaded = session !== null;
  useEffect(() => {
    if (!loaded) return;
    const h = handlersRef.current;
    if (phase === "GENERATING_QUESTION") void h.generateQuestion();
    else if (phase === "SPEAKING_QUESTION") void h.speakQuestion();
    else if (phase === "LISTENING") h.beginListening();
    else if (phase === "EVALUATING") void h.evaluate();
    else if (phase === "SHOWING_FEEDBACK") void h.showFeedback();
    else if (phase === "ENDING") void h.finish();
    if (phase !== "LISTENING" && phase !== "ENDING" && phase !== "SPEAKING_QUESTION") stopListening();
  }, [phase, loaded, stopListening]);

  // ── User actions ───────────────────────────────────────────────────────────
  const clearOvertime = ot.clear;
  const submit = useCallback(
    (skipped: boolean) => {
      const p = currentPhase();
      if (p !== "LISTENING" && p !== "SPEAKING_QUESTION") return;
      clearOvertime(false);
      const transcript = join(stopListening(), textDraftRef.current);
      cancelSpeech();
      skipRef.current = skipped;
      useInterviewStore.getState().setPendingTranscript(skipped ? "" : transcript);
      dispatch({ type: "SUBMIT" });
    },
    [dispatch, stopListening, cancelSpeech, clearOvertime],
  );
  const submitRef = useRef(submit);
  useEffect(() => {
    submitRef.current = submit;
  }, [submit]);

  const detection = useAnswerDetection({
    active: phase === "LISTENING" && inputMode === "voice",
    speaking: speech.speaking,
    getTranscript,
    getLastSpeechAt: speech.getLastSpeechAt,
    markActivity,
    onSubmit: () => submitRef.current(false),
    onNudge: () => void say(PHRASES[cfgRef.current.language].nudge).then(markActivity),
  });

  const onExtended = useCallback(() => clearOvertime(true), [clearOvertime]);
  const controls = useSessionControls({
    sessionId,
    remainingMs: timer.remainingMs,
    started: loaded && machine.phase !== "IDLE",
    getElapsedSeconds,
    silence: cancelAll,
    onExtended,
  });

  const { cancelCountdown } = detection;
  const repeatQuestion = useCallback(async () => {
    const q = lastQuestion();
    if (!q || currentPhase() !== "LISTENING") return;
    cancelCountdown();
    await say(q.text);
    markActivity();
  }, [cancelCountdown, say, markActivity]);

  const retry = useCallback(() => {
    const kind = useInterviewStore.getState().error?.retry;
    if (kind === "question") void handlersRef.current.generateQuestion();
    else if (kind === "answer") void handlersRef.current.evaluate();
  }, []);

  // Switching answer mode mid-answer: stop the mic for typing, restart it for voice.
  useEffect(() => {
    if (currentPhase() !== "LISTENING") return;
    if (inputMode === "voice") startListening();
    else stopListening();
  }, [inputMode, startListening, stopListening]);

  return {
    machine, session, questions, error, loadError, overtime: ot.overtime,
    remainingMs: timer.remainingMs,
    speech, inputMode, readAloud, textDraft, setTextDraft: updateDraft,
    countdown: detection.countdown, keepTalking: detection.keepTalking,
    actions: { ...controls, submit: () => submit(false), skip: () => submit(true), repeatQuestion, retry },
  };
}

export type SessionMachine = ReturnType<typeof useSessionMachine>;

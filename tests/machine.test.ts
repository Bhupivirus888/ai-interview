import { describe, expect, it } from "vitest";
import { INITIAL_STATE, effectivePhase, timerShouldRun, transition, type MachineEvent, type MachineState } from "@/lib/interview/machine";

const run = (events: MachineEvent[], from: MachineState = INITIAL_STATE) => events.reduce(transition, from);

describe("session state machine", () => {
  it("runs the happy path loop", () => {
    let s = run([{ type: "START", at: "GENERATING_QUESTION" }]);
    expect(s.phase).toBe("GENERATING_QUESTION");
    s = run([{ type: "QUESTION_READY" }], s);
    expect(s.phase).toBe("SPEAKING_QUESTION");
    s = run([{ type: "SPEECH_DONE" }], s);
    expect(s.phase).toBe("LISTENING");
    s = run([{ type: "SUBMIT" }], s);
    expect(s.phase).toBe("EVALUATING");
    s = run([{ type: "EVALUATED" }], s);
    expect(s.phase).toBe("SHOWING_FEEDBACK");
    s = run([{ type: "FEEDBACK_DONE", timeLeft: true }], s);
    expect(s.phase).toBe("GENERATING_QUESTION");
  });

  it("ends when no time is left after feedback", () => {
    const s = run([{ type: "FEEDBACK_DONE", timeLeft: false }, { type: "COMPLETE" }], { phase: "SHOWING_FEEDBACK", resumeTo: null });
    expect(s.phase).toBe("COMPLETED");
  });

  it("can start from a restored point", () => {
    expect(run([{ type: "START", at: "SPEAKING_QUESTION" }]).phase).toBe("SPEAKING_QUESTION");
    expect(run([{ type: "START", at: "EVALUATING" }]).phase).toBe("EVALUATING");
  });

  it("ignores events that are not valid in the current phase", () => {
    const listening: MachineState = { phase: "LISTENING", resumeTo: null };
    expect(transition(listening, { type: "QUESTION_READY" })).toBe(listening);
    expect(transition(listening, { type: "EVALUATED" })).toBe(listening);
    expect(transition(INITIAL_STATE, { type: "SUBMIT" })).toBe(INITIAL_STATE);
  });

  it("allows submitting or skipping while the question is still being spoken", () => {
    expect(transition({ phase: "SPEAKING_QUESTION", resumeTo: null }, { type: "SUBMIT" }).phase).toBe("EVALUATING");
  });

  it("pauses from any active phase and resumes to the previous one", () => {
    for (const phase of ["GENERATING_QUESTION", "SPEAKING_QUESTION", "LISTENING", "EVALUATING", "SHOWING_FEEDBACK"] as const) {
      const paused = transition({ phase, resumeTo: null }, { type: "PAUSE" });
      expect(paused).toEqual({ phase: "PAUSED", resumeTo: phase });
      expect(effectivePhase(paused)).toBe(phase);
      expect(transition(paused, { type: "RESUME" })).toEqual({ phase, resumeTo: null });
    }
  });

  it("cannot pause when idle or ending", () => {
    expect(transition(INITIAL_STATE, { type: "PAUSE" }).phase).toBe("IDLE");
    expect(transition({ phase: "ENDING", resumeTo: null }, { type: "PAUSE" }).phase).toBe("ENDING");
  });

  it("applies background results to the resume target while paused", () => {
    let s = run([{ type: "PAUSE" }], { phase: "GENERATING_QUESTION", resumeTo: null });
    s = transition(s, { type: "QUESTION_READY" });
    expect(s).toEqual({ phase: "PAUSED", resumeTo: "SPEAKING_QUESTION" });
    expect(transition(s, { type: "RESUME" }).phase).toBe("SPEAKING_QUESTION");

    let e = run([{ type: "PAUSE" }, { type: "EVALUATED" }], { phase: "EVALUATING", resumeTo: null });
    expect(e.resumeTo).toBe("SHOWING_FEEDBACK");
    e = transition(e, { type: "PAUSE" });
    expect(e.phase).toBe("PAUSED");
  });

  it("END works from any active phase, including paused, but not twice", () => {
    expect(transition({ phase: "LISTENING", resumeTo: null }, { type: "END" }).phase).toBe("ENDING");
    expect(transition({ phase: "PAUSED", resumeTo: "LISTENING" }, { type: "END" }).phase).toBe("ENDING");
    const ending: MachineState = { phase: "ENDING", resumeTo: null };
    expect(transition(ending, { type: "END" })).toBe(ending);
    expect(transition({ phase: "COMPLETED", resumeTo: null }, { type: "END" }).phase).toBe("COMPLETED");
  });

  it("runs the timer only while asking, listening or showing feedback", () => {
    expect(timerShouldRun({ phase: "SPEAKING_QUESTION", resumeTo: null })).toBe(true);
    expect(timerShouldRun({ phase: "LISTENING", resumeTo: null })).toBe(true);
    expect(timerShouldRun({ phase: "SHOWING_FEEDBACK", resumeTo: null })).toBe(true);
    expect(timerShouldRun({ phase: "GENERATING_QUESTION", resumeTo: null })).toBe(false);
    expect(timerShouldRun({ phase: "EVALUATING", resumeTo: null })).toBe(false);
    expect(timerShouldRun({ phase: "PAUSED", resumeTo: "LISTENING" })).toBe(false);
  });
});

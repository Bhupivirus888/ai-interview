/**
 * Pure session state machine.
 *
 * IDLE → GENERATING_QUESTION → SPEAKING_QUESTION → LISTENING → EVALUATING
 *      → SHOWING_FEEDBACK → (time left? GENERATING_QUESTION : ENDING) → COMPLETED
 * PAUSED can be entered from any active state and returns to the previous state.
 * Async results that arrive while paused are applied to the state we will resume into.
 */
export type Phase =
  | "IDLE"
  | "GENERATING_QUESTION"
  | "SPEAKING_QUESTION"
  | "LISTENING"
  | "EVALUATING"
  | "SHOWING_FEEDBACK"
  | "ENDING"
  | "COMPLETED"
  | "PAUSED";

export type ActivePhase = Exclude<Phase, "PAUSED">;

export interface MachineState {
  phase: Phase;
  /** Set only while PAUSED: the phase to return to. */
  resumeTo: ActivePhase | null;
}

export type MachineEvent =
  | { type: "START"; at: "GENERATING_QUESTION" | "SPEAKING_QUESTION" | "EVALUATING" }
  | { type: "QUESTION_READY" }
  | { type: "SPEECH_DONE" }
  | { type: "SUBMIT" }
  | { type: "EVALUATED" }
  | { type: "FEEDBACK_DONE"; timeLeft: boolean }
  | { type: "RETRY" }
  | { type: "PAUSE" }
  | { type: "RESUME" }
  | { type: "END" }
  | { type: "COMPLETE" };

export const INITIAL_STATE: MachineState = { phase: "IDLE", resumeTo: null };

const PAUSABLE: ReadonlySet<Phase> = new Set([
  "GENERATING_QUESTION",
  "SPEAKING_QUESTION",
  "LISTENING",
  "EVALUATING",
  "SHOWING_FEEDBACK",
]);

/** Transition for an active (non-paused) phase. Returns null when the event is not allowed. */
function step(phase: ActivePhase, event: MachineEvent): ActivePhase | null {
  switch (event.type) {
    case "START":
      return phase === "IDLE" ? event.at : null;
    case "QUESTION_READY":
      return phase === "GENERATING_QUESTION" ? "SPEAKING_QUESTION" : null;
    case "SPEECH_DONE":
      return phase === "SPEAKING_QUESTION" ? "LISTENING" : null;
    case "SUBMIT":
      // Submitting (or skipping) is allowed while the question is still being read out.
      return phase === "LISTENING" || phase === "SPEAKING_QUESTION" ? "EVALUATING" : null;
    case "EVALUATED":
      return phase === "EVALUATING" ? "SHOWING_FEEDBACK" : null;
    case "FEEDBACK_DONE":
      return phase === "SHOWING_FEEDBACK" ? (event.timeLeft ? "GENERATING_QUESTION" : "ENDING") : null;
    case "END":
      return phase === "COMPLETED" || phase === "ENDING" ? null : "ENDING";
    case "COMPLETE":
      return phase === "ENDING" ? "COMPLETED" : null;
    default:
      return null;
  }
}

export function transition(state: MachineState, event: MachineEvent): MachineState {
  if (state.phase === "PAUSED") {
    const resumeTo = state.resumeTo ?? "GENERATING_QUESTION";
    if (event.type === "RESUME") return { phase: resumeTo, resumeTo: null };
    if (event.type === "END") return { phase: "ENDING", resumeTo: null };
    if (event.type === "PAUSE") return state;
    // Background results (question generated, answer evaluated) update where we will resume.
    const next = step(resumeTo, event);
    return next ? { phase: "PAUSED", resumeTo: next } : state;
  }

  if (event.type === "PAUSE") {
    return PAUSABLE.has(state.phase) ? { phase: "PAUSED", resumeTo: state.phase as ActivePhase } : state;
  }
  if (event.type === "RESUME") return state;

  const next = step(state.phase, event);
  return next ? { phase: next, resumeTo: null } : state;
}

/** The phase that is effectively active (the resume target while paused). */
export function effectivePhase(state: MachineState): ActivePhase {
  return state.phase === "PAUSED" ? (state.resumeTo ?? "GENERATING_QUESTION") : state.phase;
}

/** The timer runs only while the candidate is being asked, answering or reading feedback. */
export function timerShouldRun(state: MachineState): boolean {
  return state.phase === "SPEAKING_QUESTION" || state.phase === "LISTENING" || state.phase === "SHOWING_FEEDBACK";
}

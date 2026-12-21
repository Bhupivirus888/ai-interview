# Plasma

A voice-driven mock interview assistant. Upload your resume, pick a role, duration and language
(English, Hindi or Hinglish), and talk to an AI interviewer. Each answer gets a score out of 10, the
"success keys" you missed and an ideal answer. A Simple and a Full report are generated at the end.

Built with Next.js 15 (App Router), TypeScript (strict), Tailwind CSS v4, shadcn-style UI
components (Radix), Prisma + SQLite, Zod, Zustand and Recharts. Speech uses the browser's free Web
Speech API: `SpeechRecognition` for speech-to-text and `speechSynthesis` for text-to-speech.

## Quick start

Requirements: Node.js 20+ and npm.

```bash
npm install                 # also runs `prisma generate`
cp .env.example .env        # then set LLM_PROVIDER and an API key (see below)
npx prisma db push          # creates prisma/dev.db
npm run dev                 # http://localhost:3000
```

Use **Google Chrome or Microsoft Edge** for voice mode. Other browsers fall back to text mode.

### Choosing an LLM provider

Set `LLM_PROVIDER` in `.env`:

| Value    | Needs                                   | Notes |
|----------|-----------------------------------------|-------|
| `gemini` | `GEMINI_API_KEY` (free tier)            | Default. Model via `GEMINI_MODEL` (default `gemini-3.5-flash-lite`); `GEMINI_FALLBACK_MODELS` are tried when it is overloaded, rate limited or retired. |
| `groq`   | `GROQ_API_KEY` (free tier)              | Model via `GROQ_MODEL` (default `llama-3.3-70b-versatile`). |
| `openai` | `OPENAI_API_KEY`, `OPENAI_BASE_URL`     | Any OpenAI-compatible API. For **Ollama**: `OPENAI_BASE_URL=http://localhost:11434/v1`, `OPENAI_API_KEY=ollama`, `OPENAI_MODEL=llama3.1`. |
| `mock`   | nothing                                 | Offline canned responses, for trying the UI without a key. It doesn't really understand answers. |

All LLM calls run on the server. Keys never reach the browser.

## Scripts

| Command             | What it does |
|---------------------|--------------|
| `npm run dev`       | Start the dev server |
| `npm run build`     | Production build |
| `npm start`         | Run the production build |
| `npm run lint`      | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test`          | Vitest: timer, state machine, pacing and Zod schemas |
| `npm run db:push`   | Apply `prisma/schema.prisma` to the database |
| `npm run db:studio` | Browse the database |

## How it works

### Interview loop (client)

`src/lib/interview/machine.ts` is a pure state machine:

```
IDLE → GENERATING_QUESTION → SPEAKING_QUESTION → LISTENING → EVALUATING
     → SHOWING_FEEDBACK → (time left? GENERATING_QUESTION : ENDING) → COMPLETED
PAUSED can be entered from any active state and returns to the previous one.
```

`useSessionMachine` reacts to each phase with side effects: API calls, speaking and listening. If a
background result arrives while paused (for example, a question finishes generating), it is applied
to the state the session will resume into.

### Voice rules (`src/lib/voice/use-speech.ts`)

- **Never listen while the AI is speaking.** Recognition is aborted before `speechSynthesis.speak()`
  and restarted only after the last utterance ends.
- `continuous` + `interimResults`. The recognition language comes from the language mode (Hinglish
  defaults to `en-IN` and can be switched to `hi-IN` in settings).
- Chrome stops recognition on its own after silence or about 60 seconds. While the app still wants
  to listen, recognition restarts and keeps adding to the same transcript, with a guard against
  restart loops.
- End of answer: after 3 or more words and 4 seconds of silence, a 3-second "Submitting in 3…2…1"
  countdown starts. Speaking again or pressing **Keep talking** cancels it.
- After 20 seconds of silence at the start of an answer, the AI asks once whether to repeat the
  question.
- Long text is split into sentences, because Chrome cuts off long utterances.

### Timer and pacing

- The timer counts down from `durationMinutes + extraMinutes`. It runs only while a question is
  being asked, answered or reviewed. It stops during pauses and while the AI is generating or
  evaluating.
- The number of questions is not fixed. Before each new question, the server compares the time left
  with the average time per question so far (`src/lib/interview/pacing.ts`).
- If time runs out mid-answer, the candidate gets up to 60 more seconds to finish. The answer is then
  evaluated, the closing line is spoken, and the report opens.

### Crash recovery

Every question and answer is saved as soon as it happens. An answer is saved *before* it is
evaluated, so the transcript is never lost. Reloading `/session/[id]` restores the chat and
continues from the right point: re-asking the pending question or re-running a failed evaluation.
The `next-question` and `answer` endpoints are idempotent.

### LLM layer

`src/lib/llm/index.ts` exposes `generateJSON<T>(prompt, schema, options)`. It handles per-attempt
timeouts (20 s for questions, 25 s for evaluation) and up to 2 retries with backoff on timeouts,
429 and 5xx errors. Every response is validated with Zod, with one "fix this JSON" repair attempt
before failing gracefully. The prompts live in `src/lib/prompts/`. The overall score is computed in
code (the average of answer scores, where skipped answers count as 0) and is never taken from the
model.

## Practice MCQs

`/practice` runs topic-based multiple-choice practice: enter any topic, the AI writes
25 questions (5 per request), and each answer is marked right or wrong straight away
with an explanation, followed by a paged review. Nothing is stored in the database.

It is a self-contained module in `src/features/practice/`; see its
[README](src/features/practice/README.md) for its files and how to remove it.
Timed mock tests are planned but not built yet.

## Project structure

```
prisma/schema.prisma          Data model (SQLite; enums as strings, JSON as text)
src/app/                      Pages + API route handlers
  page.tsx                    Landing
  setup/                      3-step setup wizard
  session/[id]/               Live interview
  report/[id]/                Simple / Full report
  history/                    Past sessions
  api/…                       resume, session, history endpoints
src/components/
  ui/                         shadcn-style primitives
  setup/  session/  report/   Feature components
src/lib/
  llm/                        Provider abstraction (gemini, groq, openai-compatible, mock)
  prompts/                    Prompt builders
  schemas/                    Zod schemas (LLM output + API input)
  interview/                  State machine, timer, pacing, session hooks
  voice/                      useSpeech, voices, mic level
  server/                     Prisma, cookies, route helpers, services
  resume/                     PDF/DOCX text extraction
src/stores/                   Zustand: setup wizard + voice preferences
tests/                        Vitest
```

## Privacy

- No login. An anonymous id in an httpOnly cookie links you to your sessions.
- That id lasts 30 days from your first visit (`USER_TTL_DAYS` in `src/lib/server/retention.ts`). After that the browser gets a new id, and the old user with all their resumes, sessions and answers is deleted. The cleanup runs in the background at most once an hour, triggered by API requests.
- Only your last 10 interviews are kept (`KEEP_SESSIONS`, same file). When you create or start a new one, older interviews are deleted with their questions and answers, along with resumes that no interview uses any more.
- Resume text is stored only in your local database and used only to generate your interview.
- Server logs contain ids, counts and error messages only: never resume text, transcripts or prompts.

## Switching to Postgres

Change `provider = "sqlite"` to `"postgresql"` in `prisma/schema.prisma`, set a `postgres://` URL in
`DATABASE_URL`, then run `npx prisma db push`.

# Practice MCQs feature

Topic-based multiple-choice practice: the user enters any topic, the AI writes 25
questions (fetched 5 at a time), and each answer is marked right or wrong straight
away with an explanation. A result page with a paged review follows.

Nothing is stored in the database. Progress lives in `sessionStorage`
The last 10 results (topic, score, date) are kept in `localStorage` (`history.ts`, `KEEP_RESULTS`); saving a new one drops the oldest.
(`plasma-practice`), so a refresh keeps the current set.

## Files

| Path | What |
| --- | --- |
| `src/features/practice/` | everything: config, schemas, prompt, server, mock, store, UI |
| `src/app/practice/page.tsx` | the `/practice` page |
| `src/app/api/practice/questions/route.ts` | `POST /api/practice/questions` |
| `tests/practice.test.ts` | schema and scoring tests |
| `src/components/layout/site-header.tsx` | the "practice" nav button (marked with a comment) |
| `src/components/layout/site-footer.tsx` | the "practice" footer link (marked with a comment) |
| `src/components/landing/practice-promo.tsx` | the homepage promo, used in `src/app/page.tsx` |

The feature only uses shared code (`@/lib/llm`, `@/lib/server/api`, `@/components/ui`);
nothing outside it imports from it.

## Removing it

1. Delete `src/features/practice/`, `src/app/practice/`, `src/app/api/practice/` and `tests/practice.test.ts`.
2. Remove the "practice" link from `site-header.tsx` and `site-footer.tsx` (both marked with a comment).
3. Delete `src/components/landing/practice-promo.tsx` and remove `<PracticePromo />` from `src/app/page.tsx`.

## Not built yet

Timed mock tests (score only at the end) are on hold.

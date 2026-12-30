# Requirement checklist

Status: **Done** means implemented and covered by the test named. Suites: U = `tests/unit`, I = `tests/integration`, B = `scripts/test-browser.ts`.

| # | Requirement | Where | Status and test |
| --- | --- | --- | --- |
| 1 | Existing project analysed | The folder was empty, so this is a new project | Done |
| 3 | Public, student and admin pages | `src/app/(marketing)`, `(auth)`, `dashboard`, `admin`, `exam` | Done. B opens every section and checks widths from 360 px to 1920 px |
| 3 | Loading, empty, error and success states | `loading.tsx`, `error.tsx`, `EmptyState`, toasts | Done. The error page has no automated test |
| 4 | Registration, login, logout, sessions | `src/server/auth.ts` | Done. I `auth` |
| 4 | Role checks on pages and API | `src/server/api.ts`, `requireAdmin` | Done. I `auth`, all admin endpoints |
| 4 | Profile management | `/dashboard/profile`, `/dashboard/settings` | Done. Password change in I `auth`; the profile form has no automated test |
| 5 | Plans, checkout, expiry, server-side limits | `src/server/subscriptions.ts` | Done. I `plans` |
| 6 | CSV import, UTF-8, validation, no duplicates | `src/lib/question-import.ts`, `scripts/import-questions.ts` | Done. U `import`, I `admin` |
| 6 | Official dataset loaded | `data/MARKORA_BCS_50_MCQ_Dataset.csv` | Done. 50 questions, 10 subjects. U `import` |
| 6 | Answers hidden before submission | `publicQuestionSelect` | Done. I `exam` |
| 7 | Two modes, navigation, review, palette | `src/components/exam/exam-runner.tsx` | Done. B |
| 7 | **Full Mock with 100 questions** | `src/server/exams.ts` | **Limited by the bank.** Uses all 50 without repeats |
| 7 | Marking +1 / −0.5 / 0 | `src/lib/scoring.ts` | Done. U `scoring`, I `exam` |
| 7 | Server timer, refresh-safe, automatic submission | `src/server/exams.ts` | Done. I `exam`, B |
| 7 | Duplicate and simultaneous requests | Row locks, unique indexes | Done. I `exam` |
| 8 | Results, charts, history, insights | `src/server/results.ts`, `src/components/charts.tsx` | Done. U `analytics`, I `exam` |
| 8 | Configurable pass mark | `passPercentage`, default 50 (assumption) | Done. I `exam` |
| 9 | Mistake Vault, retries, mastery | `src/server/mistakes.ts`, `src/lib/mastery.ts` | Done. U `scoring`, I `plans` |
| 10 | AI reports and explanations, timeout, limits | `src/server/ai.ts` | Done against a stub server. I `ai`. **Not yet run against the real OpenAI API** |
| 10 | Labelled fallback | `src/lib/ai-fallback.ts`, `ai-content.tsx` | Done. U `analytics`, I `ai`, B |
| 11 | Admin management and configuration | `src/server/admin.ts`, `src/app/admin` | Done. I `admin` |
| 12 | Schema, migrations, constraints, indexes | `prisma/` | Done |
| 13 | API structure and errors | `src/app/api`, `src/server/api.ts` | Done |
| 14 | Security requirements | README, "Security notes" | Done. I `auth`, `exam`, `plans` |
| 15 | Automated tests | `tests/`, `scripts/test-*.ts` | Done |
| 16 | Deployment prepared | README, "Deployment" | Done |
| 16 | Live public URL | <https://markora-bcs.vercel.app> | Done. Pages and logins checked live; a full live exam is still to be run |
| 17 | Documentation | `README.md` | Done |
| 18 | Git history | Milestone commits | Done |

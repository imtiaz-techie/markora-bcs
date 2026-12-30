# MARKORA BCS

A mobile-first practice platform for the BCS Preliminary exam: timed mock exams with negative marking, results by subject and topic, a Mistake Vault for missed questions, and AI study help in Bangla and English.

> **50-question limit:** a Full Mock is set to 100 questions, but the official dataset holds 50. The exam then uses all 50 once, out of 50 marks, and says so on screen. Questions are never repeated to reach 100. Add more questions and mocks grow to 100 by themselves.

**Live site:** <https://markora-bcs.vercel.app>

The [requirement checklist](docs/REQUIREMENTS.md) maps each part of the brief to its code and test.

## Quick start

Needs Node.js 22.12 or newer. PostgreSQL does not have to be installed.

```bash
npm install
cp .env.example .env      # then set the three DEMO_*_PASSWORD values, or leave them blank
npm run db:local          # terminal 1: starts PostgreSQL on port 5544, leave it running
npm run db:migrate        # terminal 2
npm run db:seed           # questions, settings and demo accounts
npm run dev               # http://localhost:3000
```

`db:local` runs a real PostgreSQL server from npm. Its files live outside the project (`%LOCALAPPDATA%\markora-bcs` on Windows, `~/.local/share/markora-bcs` elsewhere). To use your own server, set `DATABASE_URL` and skip that step.

### Demo accounts

| Account | Email | Password |
| --- | --- | --- |
| Free | `free@demo.markora.test` | `DEMO_FREE_PASSWORD` |
| Pro (365 days) | `pro@demo.markora.test` | `DEMO_PRO_PASSWORD` |
| Admin | `admin@demo.markora.test` | `DEMO_ADMIN_PASSWORD` |

If a variable is blank, the seed makes a random password and prints it once. To reset a password, set the variable and run `npm run db:seed` again.

## Features

- **Exams:** Full Mock (100 questions, 60 minutes) and Quick Commute Run (50 questions, 30 minutes), one question at a time, with a question sheet, mark for review, autosave and automatic submission.
- **Results:** score, percentage, pass or fail, subject and topic tables, charts, trend, insights and a full answer review.
- **Mistake Vault:** collects every wrong and blank answer, with retries and mastery tracking.
- **AI (Pro):** weakness analysis, a seven-day strategy and simple explanations.
- **Practice:** untimed questions with filters and search.
- **Plans:** Free and Pro, with a simulated checkout.
- **Admin:** questions, subjects, topics, users, subscriptions, exams, results and platform settings.

## Technology

| Choice | Why |
| --- | --- |
| Next.js 16 (App Router), React 19, TypeScript | Pages and API in one deployable app, with types shared from database to UI |
| PostgreSQL, Prisma 7 | Row locks, partial unique indexes and typed queries. Prisma 7 is pinned because Prisma 8 replaces the schema and client workflow |
| Tailwind CSS 4, shadcn/ui (Base UI) | Accessible components whose source lives in the repository |
| Own sessions with bcrypt | Small, easy to explain, and sessions can be revoked on the server |
| Zod | One schema per input, used by every endpoint |
| Recharts, Lucide | Charts and icons |
| OpenAI Responses API | Structured output checked against a schema, with a rule-based fallback |

## Architecture

```text
src/
  app/            pages, and thin route handlers under app/api
  components/     UI; components/ui is shadcn/ui, components/admin is admin only
  lib/            pure logic with no database: scoring, mastery, analytics, CSV parsing, validation
  server/         everything that touches the database: auth, exams, mistakes, plans, AI, admin
  proxy.ts        quick redirect for visitors with no session
prisma/           schema, migrations, seed
scripts/          local database, CSV import, test runners
tests/            unit and integration tests
```

Pages read through `src/server` directly. Browser actions go through `/api`. Both use the same functions, so a rule exists in one place. Every route handler is wrapped by `route()` in [`src/server/api.ts`](src/server/api.ts), which checks origin, session, role, rate limit and input, and formats errors.

## Interface design

- **Tokens:** colours, elevation, radius and motion live in [`src/app/globals.css`](src/app/globals.css). Navy is for navigation and one key panel per page, violet for actions, teal for progress. Answer states have their own green, red and amber.
- **Type:** Inter for Latin text and Hind Siliguri for Bangla. A mixed sentence uses both without markup.
- **Motif:** the OMR answer bubble (`src/components/brand.tsx`) is the logo, the option marker, the question palette and the only background texture.
- **Shell:** `src/components/shell` holds the folding sidebar, phone drawer and bottom bar, search (Ctrl+K), notifications and account menu. Notifications are worked out from current data in `src/server/notices.ts`; nothing is stored.
- **Performance levels:** "On track" is at or above the configured pass line, "Close" is within 15 points of it, "Weak" is lower.
- **Motion:** CSS and Recharts only, and it is switched off for people who prefer reduced motion.

## Database

```text
User ─┬─ Session
      ├─ Subscription
      ├─ Exam ─┬─ ExamAnswer ── Question ── Topic ── Subject
      │        └─ Result
      ├─ MistakeVault ── MistakeRetry      (MistakeVault also links to Question)
      ├─ PracticeAttempt                   (links to Question)
      └─ AiGeneration
PlatformSetting, RateLimit
```

- A user's plan is worked out from `Subscription` dates, not stored twice.
- A question's subject comes from its topic.
- `Exam` copies the marking rules when it starts, so later admin changes do not affect it.
- One running exam per user is enforced by a partial unique index.
- Questions used in an exam are archived instead of deleted, so past results stay complete.

The full schema is in [`prisma/schema.prisma`](prisma/schema.prisma).

| Command | Use |
| --- | --- |
| `npm run db:migrate` | Apply migrations (local and production) |
| `npm run db:migrate:dev -- --name change` | Create a migration after editing the schema |

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection. Use the pooled URL on Neon or Supabase |
| `DIRECT_URL` | No | Direct URL for migrations when `DATABASE_URL` is pooled |
| `DATABASE_POOL_MAX` | No | Connections per instance, default 10. Use about 3 on serverless hosts |
| `OPENAI_API_KEY` | No | Turns on the AI model. Blank means fallback mode |
| `OPENAI_MODEL` | No | Default `gpt-5.4-mini` |
| `OPENAI_TIMEOUT_MS` | No | Default 20000 |
| `DEMO_*_PASSWORD` | No | Demo passwords, read only by the seed |
| `TEST_DATABASE_URL` | No | Test database; its name must end in `_test` |
| `COOKIE_INSECURE` | No | `true` allows login over plain http in a production build, for example when testing on a phone by LAN address. Never set it on a public server |

## Dataset import

The official file is `data/MARKORA_BCS_50_MCQ_Dataset.csv`: 50 questions, 5 in each of 10 subjects. `npm run db:seed` imports it. To import on its own, or to load another file:

```bash
npm run db:import                                       # the official dataset
npm run db:import -- path/to/file.csv --dry-run         # check a file without saving
npm run db:import -- path/to/file.csv --archive-missing # import, and retire imported questions not in the file
```

Columns: `id, subject, topic, question, option_a, option_b, option_c, option_d, correct_answer, explanation`, saved as UTF-8.

- `correct_answer` may be `A`, `b`, `option_c`, `ঘ` or the exact text of the option.
- If any row is invalid, nothing is imported and each problem is listed with its line number.
- Rows are matched by `id`, then by question text ignoring case, spacing and punctuation. Running the import again updates questions and never duplicates them. It also overwrites admin edits to those questions.

## Authentication and authorization

- Passwords are hashed with bcrypt (cost 12). Hashes are never selected for responses.
- Login creates a random token in an `HttpOnly`, `Secure`, `SameSite=Lax` cookie. The database stores only its SHA-256 hash. Sessions last 14 days.
- Roles are `USER` and `ADMIN`. Sign-up always creates a `USER`.
- `proxy.ts` only redirects. The real check runs in every page and endpoint against the database.
- Changing a password signs out all other devices.

## Subscriptions

| | Free | Pro |
| --- | --- | --- |
| Practice questions | 20 a day | Unlimited |
| Full Mock Exams | 1 a month | Unlimited |
| Quick Commute Runs | 1 a day | Unlimited |
| Mistake Vault | Latest 10 mistakes, 5 retries a day | Everything |
| Topic analytics, trend, insights | No | Yes |
| AI tools | No | Yes |

These defaults are assumptions, since the brief gives no numbers. Admins can change them. Days and months follow Bangladesh time.

Checkout is simulated: it shows the plan, asks for confirmation, then stores the start and end dates. No payment details are collected. Expiry is checked by date on each request, so Free limits return on time without a scheduled job.

## Marking

```text
score      = correct × 1 − incorrect × 0.5        unanswered = 0
percentage = score / total marks × 100
```

The server calculates the score from saved answers. The submit endpoint reads nothing from the client. Scores can be negative.

**Pass line:** the brief sets none, so 50% is a configurable default and an assumption. The app describes it as a practice target, not an official cut-off.

## Timer

1. Starting an exam stores `startedAt` and `expiresAt` in the database.
2. The browser asks the server for the remaining time on load and whenever the tab becomes visible, then counts down on a clock that ignores changes to the device time.
3. Answers that arrive after `expiresAt` are refused, whatever the browser shows.
4. At zero the browser submits. If no browser is open, the exam is closed with its saved answers the next time its state is read.

Saving, submitting and expiring lock the exam row, so simultaneous requests cannot create two results or change a submitted answer. Submitting twice returns the first result. While an exam runs, practice, vault retries and explanations are closed because they would reveal answers.

## Mistake Vault

- Wrong and blank exam answers are added on submission. Wrong practice answers are added too.
- **Three correct retries in a row** master a question.
- A wrong retry resets the count and removes mastery. So does missing the question again in an exam or in practice.
- Every retry is stored with its answer and time.

## AI

| Feature | Endpoint |
| --- | --- |
| Weakness analysis | `POST /api/ai/weakness-analysis` with `kind: "WEAKNESS"` |
| Study strategy | `POST /api/ai/weakness-analysis` with `kind: "STRATEGY"` |
| Explain simply | `POST /api/ai/explain` with `questionId` |

Only the server calls OpenAI. It sends performance totals or the question text, never a name or email. Requests are limited to 30 an hour per user, and model explanations are reused until the question changes.

**Fallback mode** starts when there is no key, or when a call fails, times out or returns the wrong shape. Reports are then built by fixed rules from the user's own results, and explanations from the stored explanation. The response carries `source: "FALLBACK"`, and the page states that no AI model wrote it.

## API

Success is `{ "data": … }`. Failure is `{ "error": { "code", "message", "fields"? } }`.

| Status | Meaning |
| --- | --- |
| 400 / 422 | Broken JSON / failed validation |
| 401 / 403 | Not logged in / wrong role, wrong origin or `PRO_REQUIRED` |
| 404 | Missing, or belongs to someone else |
| 409 | Conflict, such as `EXAM_IN_PROGRESS`, `EXAM_SUBMITTED`, `EXAM_EXPIRED` or `ALREADY_PRO` |
| 429 | Too many requests |

| Area | Endpoints |
| --- | --- |
| Auth | `POST /api/auth/register`, `login`, `logout`, `password` · `GET /api/auth/me` · `DELETE /api/auth/sessions` |
| Profile | `PATCH /api/profile` · `PATCH /api/profile/preferences` |
| Questions | `GET /api/questions?subjectId&topicId&q&page` · `GET /api/questions/[id]` · `POST /api/practice/[id]/answer` |
| Exams | `POST /api/exams/start` · `GET /api/exams/[id]` · `POST /api/exams/[id]/answer` · `POST /api/exams/[id]/submit` |
| Results | `GET /api/results?page` · `GET /api/results/[id]` |
| Vault | `GET /api/mistakes?subjectId&topicId&status&q&page` · `POST /api/mistakes/[id]/retry` |
| AI | `POST /api/ai/weakness-analysis` · `POST /api/ai/explain` |
| Plans | `GET /api/subscriptions` · `POST /api/subscriptions/checkout` · `POST /api/subscriptions/cancel` |
| Admin | `GET /api/admin/overview`, `users`, `users/[id]`, `exams`, `results/[id]` · `GET, POST /api/admin/questions`, `subjects`, `topics` · `PUT, DELETE` on each `/[id]` · `POST /api/admin/users/[id]/subscription` · `GET, PATCH /api/admin/settings` |

## Security notes

- Prisma and tagged SQL templates send all values as parameters.
- Requests that change data are refused when their `Origin` is another site.
- Security headers include a Content Security Policy. It allows inline scripts, because Next.js needs them unless every page uses a nonce. No user text is rendered as HTML.
- Rate limits are stored in the database, so they hold across server instances. Limits by address trust `X-Forwarded-For`, so run behind a proxy that sets it, as Vercel does.
- Email addresses are not verified, and there is no password reset by email. Both need a mail service.

## Testing

```bash
npm run typecheck
npm run lint
npm test                    # unit tests, no database needed
npm run build
npm run test:integration    # HTTP tests; needs a build and npm run db:local
npm run test:browser        # Chrome or Edge; run after test:integration
```

Run the last two one after the other: they share the test database. The integration run empties that database first. It refuses any database whose name does not end in `_test`.

## Deployment (Vercel with Neon or Supabase)

**Status: live** at <https://markora-bcs.vercel.app>, on Vercel with Neon. Checked on 30 December 2026: public pages, login for all three demo accounts, the main student and admin pages, and the admin block for students. A full exam has not yet been run on the live site.

1. Create a PostgreSQL database and copy its pooled and direct URLs.
2. From your computer, with both URLs and strong `DEMO_*_PASSWORD` values in the environment, run `npm run db:migrate` and `npm run db:seed`.
3. Import the repository in Vercel. The default build command works.
4. Add `DATABASE_URL`, `DATABASE_POOL_MAX=3` and, if wanted, `OPENAI_API_KEY`.
5. Deploy, then log in with each demo account and finish one exam.

Run `npm run db:migrate` before each release that contains a new migration.

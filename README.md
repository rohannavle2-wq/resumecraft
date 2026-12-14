# ResumeCraft — Smart Resume Builder

A premium resume builder: ten ATS-friendly templates, a seven-step wizard with a live A4 preview,
server-rendered PDFs that keep the template exactly, plan gating, and AI helpers that never invent
facts about you.

- **Frontend** React 19 + TypeScript + Vite + Tailwind + Framer Motion
- **Backend** Node + Express 4 + TypeScript, zod validation, JWT access + rotating refresh tokens
- **Database** Prisma with PostgreSQL (or SQLite behind the same layer for local runs)
- **PDF** server-side HTML → Chromium (`puppeteer-core`) at 210 × 297 mm with embedded fonts

The preview and the PDF are produced by the **same renderer** (`shared/templates.ts`), so what you
see on screen is what Chromium prints. There is no screenshot step.

---

## Quick start

```bash
npm install                       # installs client + server workspaces
cp server/.env.example server/.env

# SQLite (default, no server needed)
cd server && npx prisma db push && npm run db:seed && cd ..

npm run dev                       # API on :4000, Vite on :5173 (proxying /api and /fonts)
# or a single-port build:
npm run build && npm start        # http://localhost:4000
```

Demo account after seeding: `demo@resumecraft.app` / `ResumeDemo2026` (Premium, three resumes).
Free-plan account: `free@resumecraft.app` / `ResumeDemo2026`.

### PostgreSQL instead of SQLite

```bash
cd server
npm run db:use:postgres           # swaps in prisma/schema.postgres.prisma
export DATABASE_URL="postgresql://user:pass@host:5432/resumecraft"
npx prisma generate && npx prisma db push && npm run db:seed
```

`npm run db:use:sqlite` switches back. Both schemas are identical model-for-model; the app code is
provider-agnostic. **This sandbox run used SQLite** (no Postgres server here).

---

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | API + Vite dev server together |
| `npm run build` | Builds the client into `client/dist` |
| `npm start` | Serves the built client and the API on `PORT` (default 4000) |
| `npm test` | Vitest API/unit suite (62 tests) |
| `npm run test:e2e` | Playwright suite — Chromium by default; `--project=webkit` for Safari |
| `npm run typecheck` | TypeScript across client, server and shared |
| `npm run db:push` / `db:seed` | Prisma schema push / demo data |

---

## What is where

```
shared/            types, plan rules, completion scoring, role library, the resume renderer
  templates.ts     the one HTML renderer used by the live preview and the PDF
server/
  src/app.ts       express app (exported for tests)
  src/routes/      auth, resumes (+PDF), ai, billing, account, public
  src/pdf.ts       Chromium singleton → A4 PDF buffer
  src/ai/          provider adapter (OpenAI-compatible or Gemini) + prompt library
  prisma/          schema.prisma (SQLite) and schema.postgres.prisma (identical models)
  tests/           vitest: auth, resumes/isolation/PDF, AI, public+billing, units
client/
  src/pages/       landing, templates, pricing, auth, dashboard, editor, settings, billing, legal
  src/components/  design system, ResumePreview (iframe of the real renderer), editor steps/panels
e2e/               Playwright: core journey, persistence, gating, responsive, link crawl
```

---

## Security model

- **Passwords**: bcrypt, cost 11. Never returned by any endpoint; never logged.
- **Sessions**: 20-minute JWT access token held in memory + an HttpOnly, SameSite=Lax refresh
  cookie. Refresh tokens are stored as SHA-256 hashes, rotate on every use, and a replayed rotated
  token revokes every session on the account.
- **Isolation**: every resume query is scoped by `userId` (`findFirst({ where: { id, userId } })`),
  so another account gets a 404, not someone else's data. Covered by tests.
- **At rest**: resume bodies and phone numbers are encrypted with AES-256-GCM (`v1.iv.tag.data`).
  Set `APP_ENCRYPTION_KEY` in production; a dev key is generated once in `server/.data/`.
- **Validation**: zod on every mutating route; errors come back as field-level messages.
- **Rate limits**: auth (12 per 15 min per IP+email), password reset (6/hour/IP), AI (30 per 5 min
  per user), public forms (10 per 15 min per IP), global 600/min.
- **Audit log**: auth, account, resume and AI events with IP and user agent, visible to the user in
  Settings and deleted with the account.
- **ABAC**: plan checks happen server-side on create, save, template change and every AI call.

---

## Honest states, by design

Anything that needs a credential the deployment does not have says so, in one line, with the exact
variable to set — and the button does nothing fake:

| Feature | Without keys |
| --- | --- |
| Google sign-in | Button disabled, `/api/auth/google/start` returns `GOOGLE_NOT_CONFIGURED` + hint |
| AI features | `AI_NOT_CONFIGURED` (503) with the env var to set; UI shows an inline note and a disabled button |
| Stripe checkout | `PAYMENTS_NOT_CONFIGURED` (503); plan changes are labelled **preview mode**, no charge |
| Password reset email | Token flow works; the link is surfaced in the UI with a note that SMTP is required for delivery |

---

## Tests

```bash
npm test                                            # 62 API/unit tests
npm run test:e2e                                    # Playwright, Chromium
npm run test:e2e -- --project=webkit                # Safari engine (see note below)
```

The e2e suite covers register → wizard → autosave → reload → PDF download, persistence across
logout/login, plan gating, the AI not-configured state, the reset flow, responsive layouts at
390/768/1280 px and a crawl of every internal link.

> WebKit note: the WebKit project is configured, and the engine installs in this sandbox, but the
> process crashes on its first navigation of even a trivial `data:` page — a host limitation here.
> Chromium is green; WebKit has not been validated on this machine.

---

## Deployment notes

- Serve the built client from the same origin as the API (`npm run build && npm start`), so the
  refresh cookie stays first-party.
- Set `NODE_ENV=production`, a real `JWT_SECRET`, `APP_ENCRYPTION_KEY` (32 bytes hex), `APP_URL`
  (your public URL) and a Postgres `DATABASE_URL`.
- Chromium must exist at `CHROME_PATH` for PDF export (the app returns `PDF_ENGINE_UNAVAILABLE`
  with a hint if it does not).
- Run behind HTTPS: the refresh cookie sets `Secure` automatically when the request is HTTPS.

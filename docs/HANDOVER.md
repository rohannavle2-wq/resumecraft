# ResumeCraft — hand-over

**Repo:** https://github.com/rohannavle2-wq/resumecraft (private, `main`)
**Preview:** see the URL posted in the task conversation (sandbox-hosted; it lives while the sandbox does)
**Demo login:** `demo@resumecraft.app` / `ResumeDemo2026` (Premium) · `free@resumecraft.app` / `ResumeDemo2026` (Free)

---

## What is genuinely finished

Everything below works end to end in the browser and is covered by the API suite (62 tests) and the
Chromium e2e suite (9 tests, including the responsive and link-crawl checks).

**Landing page** — navbar, hero with the exact headline and both CTAs, live resume mockup rendered by
the real renderer, statistics read from the database (not invented), six features, template strip,
how-it-works, testimonials, pricing, FAQ, CTA band, footer. Every link resolves; every button does
something.

**Auth** — register, login, logout, refresh rotation with reuse detection, forgot password (real
single-use token), reset password, profile editing, password change (signs other devices out),
session list, "sign out everywhere", account export, account delete with password confirmation. Google
login is implemented against the real OAuth endpoints and switches on with credentials.

**Dashboard** — create, edit, duplicate, delete (with confirmation), download, per-resume completion
ring and checklist, export counts, last-edited time, plan limit banner at the free-plan limit.

**Wizard (7 steps + Design + Review)** — all fields from the brief, repeatable experience / education
/ projects / certifications with reordering, skill levels per category, optional photo (downsized to
320 px client-side), role-based suggested summaries from a curated library (works with no AI key),
autosave ~0.9 s after typing with a visible save state, and a flush on tab hide.

**Live preview** — the same HTML the PDF uses, rendered in an iframe at A4 (794 × 1123 px) scaled to
the pane, with page-break markers. Typing updates it in ~110 ms. Template, accent colour, font pair,
density, text size, section order and photo visibility are all live.

**PDF export** — Chromium renders the A4 document server-side with the embedded Inter / Source Serif
fonts; downloads preserve the template exactly, increment the export counter and are audited. Print
uses a print stylesheet from the same HTML.

**10 templates** — Modern Professional, Minimalist, Corporate, Creative, Student/Fresher, Software
Developer, Business Analyst, Marketing, Executive, Academic. Each has its own header treatment,
heading style, skills rendering and density; content is shared, so switching never loses a word.

**Plans and gating** — Free (4 basic templates, 1 resume), Pro (all templates, unlimited resumes, AI
assistants), Premium (+ analysis, tailoring, cover letters). Enforced in the API on create, save,
template change and every AI call; the UI mirrors it. Without Stripe, plan changes are labelled
**preview mode** and take no money.

**Security** — bcrypt, JWT access + rotating refresh with reuse detection, per-user isolation on every
query (tested), AES-256-GCM for resume bodies and phone numbers, zod validation everywhere, audit log
visible in Settings, rate limits on auth / reset / AI / public forms.

**Tests** — `npm test`: 62 passing (auth, resumes + isolation + PDF, AI with a mocked provider, public,
billing, account, renderer/XSS/completion/roles/crypto/prompt units). `npm run test:e2e`: 9 passing on
Chromium, including register → wizard → save → reload → PDF, persistence across logout/login, gating,
AI not-configured state, reset flow, 390/768/1280 px and the link crawl.

---

## What is stubbed, and exactly why

| Area | State | Why |
| --- | --- | --- |
| Google sign-in | Real flow, switched off | Needs `GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET`. The button is disabled and says so; `/api/auth/google/start` returns `GOOGLE_NOT_CONFIGURED` with the hint. |
| AI features | Wired to a real backend, no provider | Needs `OPENAI_API_KEY` (or `GEMINI_API_KEY`). Without it every AI endpoint returns 503 `AI_NOT_CONFIGURED` with the variable to set, and the UI shows an inline note with the button disabled. No text is ever fabricated. |
| Stripe checkout | Test-mode code path, not connected | Needs `STRIPE_SECRET_KEY`, `STRIPE_PRICE_PRO`, `STRIPE_PRICE_PREMIUM`. Any `sk_live_` key is refused by the server. Plans can be switched in preview mode (labelled) so gating is demonstrable. |
| Password-reset email | Token flow works; delivery doesn't | No SMTP provider here. The reset link is returned to the browser and shown with a note; it expires in an hour and is single-use. With `SMTP_*` set, the same flow sends mail. |
| Testimonials | Seeded beta quotes | The three quotes are reviewer-style placeholders marked "Beta feedback". Replace them with real quotes before launch — they live in `server/src/routes/public.ts`. |
| Hosting / domain | Not deployed | No host or domain was provided. `npm run build && npm start` serves everything on one port; set `APP_URL` and `NODE_ENV=production` behind HTTPS. |
| WebKit | Not validated here | The Playwright WebKit project is committed and the engine installs, but the WebKit process crashes on its first navigation of even a `data:` URL in this sandbox. Chromium is green. |

---

## Steps only you can do

1. **Google OAuth client** — Google Cloud Console → APIs & Services → Credentials → *Create
   credentials* → OAuth client ID → Web application. Authorised redirect URI:
   `<your-domain>/api/auth/google/callback` (localhost during dev:
   `http://localhost:4000/api/auth/google/callback`). Copy the client ID and secret into
   `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`. The button enables itself on restart.
2. **AI provider key** — `OPENAI_API_KEY` (or `GEMINI_API_KEY`), optionally `OPENAI_MODEL` /
   `GEMINI_MODEL` and `OPENAI_BASE_URL` for an OpenAI-compatible gateway. Keys stay server-side; the
   browser bundle never sees them. Then AI buttons move from "not configured" to live.
3. **Stripe (test, then live)** — Dashboard → Developers → API keys → copy the **test** secret key
   into `STRIPE_SECRET_KEY`, create one monthly Price for Pro and one for Premium and put their IDs
   in `STRIPE_PRICE_PRO` / `STRIPE_PRICE_PREMIUM`. Add a webhook to
   `<your-domain>/api/billing/webhook` for `checkout.session.completed` and copy its signing secret
   into `STRIPE_WEBHOOK_SECRET`. Replace with `sk_live_…` only when you are ready to charge for real.
4. **SMTP for reset emails** — any provider (Resend, Postmark, SES, Google Workspace): set
   `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`. Reset links then arrive by email
   instead of being shown on screen.
5. **Domain and hosting** — point a host at the repo, set `APP_URL=https://your-domain`,
   `NODE_ENV=production`, a 32-byte `APP_ENCRYPTION_KEY` and `JWT_SECRET`, a Postgres `DATABASE_URL`
   (`cd server && npm run db:use:postgres && npx prisma db push`), and make sure Chromium exists at
   `CHROME_PATH` for PDFs. The Docker notes in the README cover the single-origin setup.
6. **Replace the beta testimonials** with real ones before you show this to customers.

---

## Environment variables

`server/.env.example` documents every one. The three that must never ship in a repo:
`JWT_SECRET`, `APP_ENCRYPTION_KEY`, and any provider key. `.env`, `.data/`, `*.db` are git-ignored.

## Known limits (not bugs, worth knowing)

- A resume longer than three pages is allowed but the last page is paginated by the browser; there is
  no manual page break control yet.
- The free plan is capped at one resume server-side; downgrading a Pro account never deletes resumes,
  the extra ones simply cannot be created until you delete one.
- PDF generation runs one Chromium instance with a 2-request concurrency guard; on a small host, queue
  rather than parallelise.

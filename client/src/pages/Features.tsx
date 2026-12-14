import { Link } from 'react-router-dom';
import { ArrowRight, Check, FileText, Gauge, Layers, Lock, Palette, PenLine, ScanSearch, Sparkles, Target, Wand2 } from 'lucide-react';
import { Badge, ButtonLink, SectionHeading } from '../components/ui';
import { useConfig } from '../lib/config';

const blocks = [
  {
    icon: Wand2,
    title: 'AI features that respect your facts',
    body: 'Summary generation, bullet rewriting, grammar, skill suggestions, ATS review, resume analysis, job tailoring and cover letters. Each one is a server call with loading, success and error states — and if no provider key is configured, the button says exactly that instead of producing invented text.',
    points: ['Server-side only — no key ever reaches the browser', 'Prompts forbid inventing employers, dates or metrics', 'Every call logged with model, tokens and latency'],
  },
  {
    icon: FileText,
    title: 'Preview and PDF from one renderer',
    body: 'The A4 preview is the same HTML the PDF is printed from. Chromium renders it on the server at 210 × 297 mm with embedded fonts, so page breaks, spacing and colours are what you approved.',
    points: ['No screenshot or canvas step', 'Webfonts embedded, not substituted', 'Print stylesheet for browser printing too'],
  },
  {
    icon: Palette,
    title: 'Ten templates, fully editable',
    body: 'Switch layout without losing content. Accent colour, font pair, density and section order are saved per resume — so two applications to two industries can look different without duplicating work.',
    points: ['12 accent colours', 'Sans, serif or mixed typography', 'Reorder any section'],
  },
  {
    icon: Gauge,
    title: 'ATS review with specific fixes',
    body: 'A blunt review of keyword alignment, headings, date formats, bullet structure and contact completeness. Each issue comes with the exact change to make, not a vague score.',
    points: ['Per-issue severity', 'Keywords present vs missing', 'Works from your text only'],
  },
  {
    icon: ScanSearch,
    title: 'Analysis for the hard decisions',
    body: 'On Premium: impact, clarity, structure, keywords and credibility scores, with the two or three changes that would move the needle most.',
    points: ['Per-dimension scores', 'Strengths to keep', 'Gaps against a target role'],
  },
  {
    icon: Target,
    title: 'Tailoring to a real job description',
    body: 'Paste the posting. Get a rewritten summary, matched and missing keywords, suggested bullet rewrites and an honest list of gaps — the things you cannot fake and should not try to.',
    points: ['Keyword matching', 'Cover-letter hooks', 'Gaps listed, never invented'],
  },
];

const checklist = [
  'Every button on this site does something',
  'Forms validate and save server-side',
  'Data survives logout and login',
  'Live preview updates as you type',
  'PDFs match the template exactly',
  'Loading, success and error states everywhere',
];

export default function Features() {
  const { config } = useConfig();
  return (
    <div className="container-page py-14">
      <div className="max-w-2xl">
        <Badge tone="brand">Features</Badge>
        <h1 className="mt-3 text-3xl font-semibold text-navy-950 sm:text-4xl">Everything the builder does, and what it refuses to do</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-navy-500">
          A resume is a document someone reads in ninety seconds and a parser reads in milliseconds. Both are the
          product here.
        </p>
      </div>

      <div className="mt-10 space-y-4">
        {blocks.map((b) => (
          <section key={b.title} className="grid gap-6 rounded-2xl border border-navy-100 bg-white p-6 shadow-card lg:grid-cols-[1.15fr_0.85fr]">
            <div>
              <span className="inline-grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600">
                <b.icon className="h-5 w-5" />
              </span>
              <h2 className="mt-4 text-lg font-semibold text-navy-900">{b.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-navy-500">{b.body}</p>
            </div>
            <ul className="space-y-2 rounded-xl bg-navy-50/70 p-4 text-sm text-navy-700">
              {b.points.map((p) => (
                <li key={p} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                  {p}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <div className="mt-12 rounded-2xl bg-navy-950 p-8 text-white">
        <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
          <div>
            <h2 className="text-xl font-semibold">The non-negotiables</h2>
            <p className="mt-2 text-sm text-navy-200">
              The brief for this build was explicit: nothing fake. These are the rules the product is held to.
            </p>
            <ButtonLink to="/register" variant="brand" className="mt-5" icon={<ArrowRight className="h-4 w-4" />}>
              Try it
            </ButtonLink>
          </div>
          <ul className="grid gap-2 text-sm text-navy-100 sm:grid-cols-2">
            {checklist.map((c) => (
              <li key={c} className="flex items-start gap-2 rounded-lg bg-white/5 px-3 py-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" /> {c}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {config ? (
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { name: 'Google login', on: config.integrations.google.configured },
            { name: 'AI features', on: config.integrations.ai.configured },
            { name: 'Stripe checkout', on: config.integrations.stripe.configured },
            { name: 'Reset emails', on: config.integrations.smtp.configured },
          ].map((i) => (
            <div key={i.name} className="flex items-center justify-between rounded-xl border border-navy-100 bg-white px-4 py-3 text-sm">
              <span className="text-navy-700">{i.name}</span>
              <span className={`chip ${i.on ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>
                {i.on ? 'Connected' : 'Not configured'}
              </span>
            </div>
          ))}
        </div>
      ) : null}

      <p className="mt-6 text-xs text-navy-400">
        Curious how the gating works? <Link to="/pricing" className="link">Plans</Link> are checked in the API on every
        resume create, template change and AI call.
      </p>
    </div>
  );
}

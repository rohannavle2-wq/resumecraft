import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BadgeCheck,
  Check,
  ChevronDown,
  Download,
  FileText,
  Gauge,
  Layers,
  Lock,
  Palette,
  PenLine,
  Sparkles,
  Star,
  Wand2,
  Zap,
} from 'lucide-react';
import { ResumePreview } from '../components/ResumePreview';
import { Badge, ButtonLink, SectionHeading } from '../components/ui';
import { useConfig } from '../lib/config';
import { api } from '../lib/api';
import { THUMB_CONTENT } from '@shared/demo';
import { TEMPLATES, TEMPLATE_MAP, defaultTheme } from '@shared/types';
import { renderResumeHtml } from '@shared/templates';

function useDemoHtml(templateId: string, accent?: string) {
  return useMemo(() => {
    const tpl = TEMPLATE_MAP[templateId];
    const theme = {
      ...defaultTheme(),
      templateId: tpl.id,
      accent: accent ?? tpl.accent,
      font: tpl.font,
      density: tpl.density,
    };
    return renderResumeHtml(THUMB_CONTENT, theme, { baseUrl: '' });
  }, [templateId, accent]);
}

function HeroMockups() {
  const modern = useDemoHtml('modern');

  return (
    <div className="relative mx-auto w-full max-w-[470px]">
      <div className="pointer-events-none absolute -inset-8 -z-10 rounded-[3rem] bg-gradient-to-br from-brand-200/40 via-white to-navy-200/40 blur-2xl" />

      {/* depth: a second sheet peeking out behind the live one */}
      <div className="absolute inset-0 translate-x-3 translate-y-3 rotate-[2deg] rounded-2xl border border-navy-100 bg-white/80 shadow-card" />

      <motion.div
        initial={{ opacity: 0, y: 24, rotate: -1.5 }}
        animate={{ opacity: 1, y: 0, rotate: -1.5 }}
        transition={{ duration: 0.65 }}
        className="relative overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-lift ring-1 ring-navy-900/[0.04]"
      >
        <ResumePreview html={modern} clipHeight={620} />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-white via-white/70 to-transparent" />
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 }}
        className="relative mt-4 flex flex-wrap items-center gap-2"
      >
        <span className="chip bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100">
          <BadgeCheck className="h-3.5 w-3.5" /> ATS-friendly
        </span>
        <span className="chip bg-white text-navy-700 shadow-card ring-1 ring-navy-100">
          <Download className="h-3.5 w-3.5 text-brand-600" /> PDF keeps the layout
        </span>
        <span className="chip bg-white text-navy-700 shadow-card ring-1 ring-navy-100">
          <Layers className="h-3.5 w-3.5 text-brand-600" /> 10 templates
        </span>
      </motion.div>
    </div>
  );
}

function Stats() {
  const [stats, setStats] = useState<{ users: number; resumes: number; exports: number; templates: number; live: boolean } | null>(null);

  useEffect(() => {
    api<{ users: number; resumes: number; exports: number; templates: number; live: boolean }>('/api/public/stats')
      .then(setStats)
      .catch(() => setStats(null));
  }, []);

  const items = [
    { label: 'Resumes created', value: stats?.resumes, suffix: '' },
    { label: 'Members building here', value: stats?.users, suffix: '' },
    { label: 'PDFs exported', value: stats?.exports, suffix: '' },
    { label: 'Professional templates', value: stats?.templates ?? TEMPLATES.length, suffix: '' },
  ];

  return (
    <div className="border-y border-navy-100 bg-navy-50/50">
      <div className="container-page grid grid-cols-2 gap-6 py-8 sm:grid-cols-4">
        {items.map((s) => (
          <div key={s.label} className="text-center">
            <p className="text-2xl font-semibold tracking-tight text-navy-900 sm:text-3xl">
              {s.value === undefined ? <span className="inline-block h-7 w-12 animate-pulse rounded bg-navy-100" /> : s.value.toLocaleString()}
              {s.suffix}
            </p>
            <p className="mt-1 text-xs font-medium uppercase tracking-wide text-navy-500">{s.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

const features = [
  {
    icon: Wand2,
    title: 'AI that edits, not invents',
    body: 'Generate a summary, tighten a bullet, check grammar or review the whole resume. Every call goes through our server and works only from the facts you typed in.',
  },
  {
    icon: Gauge,
    title: 'ATS score you can act on',
    body: 'A plain-language review of keyword alignment, section headings, date consistency and the things parsers choke on — with the exact fix for each.',
  },
  {
    icon: FileText,
    title: 'Live A4 preview',
    body: 'Type on the left, watch the page on the right. Spacing, page breaks and fonts are the same renderer that produces your PDF, so nothing shifts at export.',
  },
  {
    icon: Palette,
    title: 'Ten templates, one click',
    body: 'Switch template without retyping a word. Every template keeps your content and re-flows it — accent colour, font pair and density are yours to tune.',
  },
  {
    icon: Layers,
    title: 'Sections that reorder',
    body: 'Fresher applying with projects? Put projects above experience. Ten years in? Lead with the work. The order is part of the saved resume.',
  },
  {
    icon: Lock,
    title: 'Private by default',
    body: 'Resume bodies are encrypted at rest, sessions rotate, and every resume is scoped to your account on the server — not just hidden in the interface.',
  },
];

function FeatureGrid() {
  return (
    <section id="features" className="container-page py-20">
      <SectionHeading
        eyebrow="Why ResumeCraft"
        title="Built for the part of job hunting nobody enjoys"
        body="You already know what you did. The hard part is proving it on one page, in a format a machine will read and a person will trust."
      />
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((f, i) => (
          <motion.div
            key={f.title}
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.4, delay: i * 0.04 }}
            className="group rounded-2xl border border-navy-100 bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lift"
          >
            <span className="inline-grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600 transition group-hover:bg-brand-600 group-hover:text-white">
              <f.icon className="h-5 w-5" />
            </span>
            <h3 className="mt-4 text-base font-semibold text-navy-900">{f.title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-navy-500">{f.body}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

function TemplateStrip() {
  const picks = ['modern', 'corporate', 'creative', 'student', 'developer', 'executive'];
  return (
    <section className="bg-navy-950 py-20 text-white">
      <div className="container-page">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-xl">
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-brand-300">Templates</p>
            <h2 className="text-3xl font-semibold sm:text-4xl">Ten layouts. None of them a compromise.</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-navy-200">
              Every template is single-column where it matters for parsing, with the structure a recruiter expects.
              Preview any of them with your own content before you commit.
            </p>
          </div>
          <ButtonLink to="/templates" variant="ghost" className="border-white/20 bg-white/5 text-white hover:bg-white/10" icon={<ArrowRight className="h-4 w-4" />}>
            Browse all templates
          </ButtonLink>
        </div>
        <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {picks.map((id) => (
            <TemplateThumb key={id} id={id} />
          ))}
        </div>
      </div>
    </section>
  );
}

function TemplateThumb({ id }: { id: string }) {
  const html = useDemoHtml(id);
  const tpl = TEMPLATE_MAP[id];
  return (
    <Link
      to={`/templates?t=${id}`}
      className="group overflow-hidden rounded-xl border border-white/10 bg-white/[0.04] p-1.5 transition hover:border-white/25 hover:bg-white/[0.08]"
    >
      <div className="overflow-hidden rounded-lg bg-white">
        <ResumePreview html={html} clipHeight={300} />
      </div>
      <p className="mt-2 truncate px-1 pb-1 text-[11px] font-medium text-navy-200 group-hover:text-white">{tpl.name}</p>
    </Link>
  );
}

function HowItWorks() {
  const steps = [
    { icon: PenLine, title: 'Fill in the seven steps', body: 'Personal details, summary, experience, education, skills, projects, certifications. Autosaved as you type.' },
    { icon: Palette, title: 'Pick a template and tune it', body: 'Swap layouts, set the accent colour and density, reorder sections — the preview updates instantly.' },
    { icon: Download, title: 'Download the PDF', body: 'Rendered on the server with Chromium, so the file matches the preview exactly. Re-download any time after an edit.' },
  ];
  return (
    <section className="container-page py-20">
      <SectionHeading eyebrow="How it works" title="Three steps from blank page to interview-ready" center />
      <div className="mt-10 grid gap-5 md:grid-cols-3">
        {steps.map((s, i) => (
          <div key={s.title} className="relative rounded-2xl border border-navy-100 bg-white p-6 shadow-card">
            <span className="absolute right-5 top-5 text-4xl font-semibold text-navy-100">{i + 1}</span>
            <s.icon className="h-6 w-6 text-brand-600" />
            <h3 className="mt-4 text-base font-semibold text-navy-900">{s.title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-navy-500">{s.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Testimonials() {
  const [data, setData] = useState<{ beta: boolean; items: { name: string; role: string; quote: string; rating: number }[] } | null>(null);
  useEffect(() => {
    api<{ beta: boolean; items: { name: string; role: string; quote: string; rating: number }[] }>('/api/public/testimonials')
      .then(setData)
      .catch(() => undefined);
  }, []);
  if (!data) return null;

  return (
    <section className="container-page py-20">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading eyebrow="Early users" title="What people are saying" />
        {data.beta ? <Badge tone="amber">Beta feedback</Badge> : null}
      </div>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {data.items.map((t) => (
          <figure key={t.name} className="rounded-2xl border border-navy-100 bg-white p-5 shadow-card">
            <div className="flex gap-0.5 text-amber-400" aria-label={`${t.rating} out of 5`}>
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className={`h-3.5 w-3.5 ${i < t.rating ? 'fill-current' : 'text-navy-200'}`} />
              ))}
            </div>
            <blockquote className="mt-3 text-sm leading-relaxed text-navy-700">“{t.quote}”</blockquote>
            <figcaption className="mt-4 text-xs text-navy-500">
              <span className="font-semibold text-navy-900">{t.name}</span> · {t.role}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

const plans = [
  {
    id: 'free',
    name: 'Free',
    price: 0,
    tagline: 'Get one resume out the door.',
    features: ['4 basic templates', 'One resume', 'PDF download', 'Live A4 preview', 'Autosave'],
    cta: 'Start free',
    highlight: false,
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 9,
    tagline: 'For an active job search.',
    features: ['All 10 templates', 'Unlimited resumes', 'AI summaries, bullets & grammar', 'ATS optimisation', 'Skill suggestions', 'Every font and colour option'],
    cta: 'Choose Pro',
    highlight: true,
  },
  {
    id: 'premium',
    name: 'Premium',
    price: 19,
    tagline: 'For roles you really want.',
    features: ['Everything in Pro', 'Advanced resume analysis', 'Job-description tailoring', 'Cover letter generation', 'Priority PDF rendering'],
    cta: 'Choose Premium',
    highlight: false,
  },
];

function PricingCards({ compact = false }: { compact?: boolean }) {
  const { config } = useConfig();
  return (
    <div className={`grid gap-4 ${compact ? 'md:grid-cols-3' : 'md:grid-cols-3'}`}>
      {plans.map((p) => (
        <div
          key={p.id}
          className={`relative flex flex-col rounded-2xl border p-6 ${
            p.highlight ? 'border-brand-200 bg-white shadow-lift ring-1 ring-brand-100' : 'border-navy-100 bg-white shadow-card'
          }`}
        >
          {p.highlight ? (
            <span className="absolute -top-3 left-6 rounded-full bg-brand-600 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-white">
              Most popular
            </span>
          ) : null}
          <h3 className="text-lg font-semibold text-navy-900">{p.name}</h3>
          <p className="mt-0.5 text-sm text-navy-500">{p.tagline}</p>
          <p className="mt-5 flex items-baseline gap-1">
            <span className="text-4xl font-semibold tracking-tight text-navy-900">${p.price}</span>
            <span className="text-sm text-navy-500">/month</span>
          </p>
          <ul className="mt-5 space-y-2.5 text-sm text-navy-600">
            {p.features.map((f) => (
              <li key={f} className="flex items-start gap-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                {f}
              </li>
            ))}
          </ul>
          <div className="mt-6 pt-1">
            <Link to={p.id === 'free' ? '/register' : `/billing?plan=${p.id}`} className={`w-full ${p.highlight ? 'btn-brand' : 'btn-ghost'}`}>
              {p.cta}
            </Link>
            {p.id !== 'free' && config && !config.integrations.stripe.configured ? (
              <p className="mt-2 text-center text-[11px] text-navy-400">Checkout opens once Stripe keys are set</p>
            ) : null}
          </div>
        </div>
      ))}
    </div>
  );
}

export function PricingSection() {
  return (
    <section id="pricing" className="container-page py-20">
      <SectionHeading
        eyebrow="Pricing"
        title="Pay for the search, not for the software"
        body="Cancel any time. The free plan is a real plan — you can finish a resume and download it without a card."
        center
      />
      <div className="mt-10">
        <PricingCards />
      </div>
      <p className="mt-5 text-center text-xs text-navy-400">
        Prices in USD. Plan limits are enforced on the server, not in the browser.
      </p>
    </section>
  );
}

const faqs = [
  {
    q: 'Is the resume really ATS-friendly?',
    a: 'The templates are single-column where the content flows, use real text (never images or text boxes), keep contact details in the body, and use standard section headings. The ATS check then reviews the text itself for keyword alignment, date formats and structure issues.',
  },
  {
    q: 'Does the PDF look exactly like the preview?',
    a: 'Yes. The preview and the PDF come from the same HTML renderer; the PDF is produced by Chromium on the server at A4 with embedded fonts. There is no screenshot step and no re-layout.',
  },
  {
    q: 'What do the AI features need?',
    a: 'A server-side provider key (OpenAI or Gemini). Until one is set, every AI button shows a clear "not configured" state with the exact variable to set — it never pretends to have written anything.',
  },
  {
    q: 'Can I keep editing after downloading?',
    a: 'Every resume stays in your dashboard with its template, colours and section order. Open it, change a line, download again — the export count and last-updated date are tracked per resume.',
  },
  {
    q: 'What happens to my data if I delete my account?',
    a: 'Deleting the account removes the user, every resume, every session and every reset token from the database immediately. You can export a summary of your account first from Settings.',
  },
  {
    q: 'Do you support Google sign-in?',
    a: 'Google sign-in is built and switches on the moment a Google OAuth client ID and secret are configured. Without them the button is visibly disabled and says why, rather than opening a broken consent screen.',
  },
];

function FAQ() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section className="container-page py-20">
      <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
        <SectionHeading eyebrow="FAQ" title="Questions worth answering properly" body="If yours is not here, the contact form goes to a real inbox." />
        <div className="divide-y divide-navy-100 rounded-2xl border border-navy-100 bg-white">
          {faqs.map((f, i) => (
            <div key={f.q}>
              <button
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                onClick={() => setOpen(open === i ? null : i)}
                aria-expanded={open === i}
              >
                <span className="text-sm font-semibold text-navy-900">{f.q}</span>
                <ChevronDown className={`h-4 w-4 shrink-0 text-navy-400 transition ${open === i ? 'rotate-180' : ''}`} />
              </button>
              {open === i ? <p className="px-5 pb-4 text-sm leading-relaxed text-navy-500">{f.a}</p> : null}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function FinalCTA() {
  return (
    <section className="container-page pb-20">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-navy-900 via-navy-900 to-brand-800 px-6 py-14 text-center text-white sm:px-12">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-brand-500/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-navy-400/20 blur-3xl" />
        <h2 className="mx-auto max-w-2xl text-3xl font-semibold sm:text-4xl">Your next resume is twenty minutes away.</h2>
        <p className="mx-auto mt-3 max-w-xl text-[15px] text-navy-200">
          Start free, keep the layout, download the PDF. No card, no watermark, no “upgrade to export”.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <ButtonLink to="/register" variant="brand" className="px-6 py-3 text-base" icon={<Sparkles className="h-4 w-4" />}>
            Create My Resume
          </ButtonLink>
          <ButtonLink to="/templates" variant="ghost" className="border-white/20 bg-white/5 px-6 py-3 text-base text-white hover:bg-white/10">
            Explore Templates
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}

export default function Landing() {
  return (
    <div>
      <section className="relative overflow-x-clip">
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_70%_0%,rgba(124,58,237,0.10),transparent),radial-gradient(50%_40%_at_10%_10%,rgba(15,26,48,0.06),transparent)]" />
        <div className="container-page grid items-center gap-12 py-14 lg:grid-cols-[1.05fr_0.95fr] lg:py-20">
          <div>
            <Badge tone="brand" className="mb-4">
              <Zap className="h-3 w-3" /> ATS-friendly by construction
            </Badge>
            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55 }}
              className="text-[2rem] font-semibold leading-[1.1] text-navy-950 sm:text-5xl lg:text-[3.4rem]"
            >
              Build Your Professional Resume in Minutes!
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08 }}
              className="mt-5 max-w-xl text-[17px] leading-relaxed text-navy-600"
            >
              Create stunning, ATS-friendly resumes that help you stand out and land your dream job.
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.16 }}
              className="mt-8 flex flex-wrap items-center gap-3"
            >
              <ButtonLink to="/register" variant="brand" className="px-6 py-3 text-base" icon={<Sparkles className="h-4 w-4" />}>
                Create My Resume
              </ButtonLink>
              <ButtonLink to="/templates" variant="ghost" className="px-6 py-3 text-base" icon={<Layers className="h-4 w-4" />}>
                Explore Templates
              </ButtonLink>
            </motion.div>
            <motion.ul
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-navy-500"
            >
              {['No credit card', 'PDF export included', 'Your data stays yours'].map((t) => (
                <li key={t} className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-500" /> {t}
                </li>
              ))}
            </motion.ul>
          </div>
          <HeroMockups />
        </div>
      </section>

      <Stats />
      <FeatureGrid />
      <TemplateStrip />
      <HowItWorks />
      <Testimonials />
      <PricingSection />
      <FAQ />
      <FinalCTA />
    </div>
  );
}

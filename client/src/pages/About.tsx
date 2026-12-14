import { Link } from 'react-router-dom';
import { Check, ShieldCheck, Sparkles } from 'lucide-react';
import { GitHubIcon } from '../components/SocialIcons';
import { ButtonLink, SectionHeading } from '../components/ui';

export default function About() {
  return (
    <div className="container-page max-w-3xl py-14">
      <SectionHeading eyebrow="About" title="A resume builder that tells you the truth" />
      <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-navy-600">
        <p>
          ResumeCraft exists because most resume builders optimise for looking impressive in a screenshot. Then you export
          a PDF, the columns collapse, the icons vanish, and an applicant tracking system reads your name as a job title.
        </p>
        <p>
          This one is built the other way around: the PDF and the preview come from one renderer, the templates are
          single-column where content flows, and every AI feature is told to work only from the facts you typed in.
        </p>
        <p>
          It is also built to be honest about what it cannot do. Where a feature needs a key or an account that is not
          connected — Google sign-in, an AI provider, Stripe, an SMTP server — the interface says so in plain words and
          tells you what to set. There are no dead buttons pretending to work.
        </p>
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        {[
          { icon: Sparkles, title: 'One renderer', body: 'Preview and PDF share the same HTML and fonts.' },
          { icon: ShieldCheck, title: 'Encrypted at rest', body: 'Resume content is AES-256-GCM encrypted in the database.' },
          { icon: GitHubIcon, title: 'Built in the open', body: 'React, Express, Prisma, Playwright — nothing exotic.' },
        ].map((c) => (
          <div key={c.title} className="card p-4">
            <c.icon className="h-5 w-5 text-brand-600" />
            <p className="mt-2 text-sm font-semibold text-navy-900">{c.title}</p>
            <p className="mt-0.5 text-xs text-navy-500">{c.body}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 rounded-2xl border border-navy-100 bg-navy-50/60 p-5">
        <p className="text-sm font-semibold text-navy-900">What this build does not do</p>
        <ul className="mt-2 space-y-1.5 text-xs text-navy-600">
          {[
            'No live payments: Stripe test mode only, and only once keys are configured.',
            'No email delivery without an SMTP provider (reset links surface in the UI instead).',
            'No AI text without a provider key — it never fabricates a summary.',
            'No imported PDFs or LinkedIn scraping.',
          ].map((t) => (
            <li key={t} className="flex items-start gap-2">
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-navy-400" /> {t}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <ButtonLink to="/register" variant="brand">
          Create a resume
        </ButtonLink>
        <ButtonLink to="/templates" variant="ghost">
          See the templates
        </ButtonLink>
        <Link to="/contact" className="btn-subtle">
          Talk to us
        </Link>
      </div>
    </div>
  );
}

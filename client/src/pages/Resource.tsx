import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check } from 'lucide-react';
import { SectionHeading } from '../components/ui';
import { ROLES } from '@shared/roles';

const content: Record<string, { title: string; eyebrow: string; body: string; points: string[] }> = {
  'ats-guide': {
    eyebrow: 'Resource',
    title: 'How an ATS actually reads your resume',
    body: 'Applicant tracking systems parse text, not design. They strip the layout, read top to bottom, and try to map what remains onto fields: name, contact, employer, title, dates, education. Anything that lives in an image, a text box, a header/footer, or a multi-column table can be dropped entirely.',
    points: [
      'Keep contact details in the body of the document, not in the page header.',
      'Use real text for your name and headings — never an image of a name.',
      'Avoid tables for layout; a single content column parses reliably.',
      'Use standard headings: Experience, Education, Skills, Projects, Certifications.',
      'Write dates consistently: "Mar 2021 – Present" or "03/2021 – Present", not both.',
      'Submit PDF or DOCX as the posting asks; a scanned PDF is unreadable to a parser.',
      'Spell out an acronym once, then use it — "applicant tracking system (ATS)".',
    ],
  },
  'bullet-formulas': {
    eyebrow: 'Resource',
    title: 'Bullet formulas that survive a skim',
    body: 'A recruiter gives each bullet about two seconds. The pattern that works is consistent: a strong past-tense verb, what you did, how you did it, and a measurable result. If you do not have a number, the "how" carries the bullet — but never invent one.',
    points: [
      'Led a four-engineer team rewriting checkout, cutting p95 latency from 820 ms to 310 ms.',
      'Reduced payment failures by 31% by adding idempotent retries and a fallback gateway.',
      'Ran 18 discovery interviews and cut the roadmap from 14 initiatives to 6 with clearer outcomes.',
      'Built 24 dashboards used weekly by 60 people, replacing a 9-hour manual report.',
      'Hired 14 roles in six months, reducing time-to-hire from 52 to 31 days.',
    ],
  },
  faq: {
    eyebrow: 'Resource',
    title: 'Frequently asked questions',
    body: 'The short answers to what people ask before they start.',
    points: [
      'Your resume stays editable after download — reopen it from the dashboard and export again.',
      'The free plan includes one resume, three templates and unlimited downloads of that resume.',
      'Switching templates never deletes content; section order and colours are saved per resume.',
      'Resume content is encrypted at rest; the audit log shows every export.',
    ],
  },
};

export default function Resource() {
  const { slug = '' } = useParams();
  const page = content[slug];

  if (!page) {
    return (
      <div className="container-page max-w-2xl py-16 text-center">
        <h1 className="text-2xl font-semibold text-navy-900">That resource is not here</h1>
        <Link to="/" className="btn-ghost mt-4">
          Back home
        </Link>
      </div>
    );
  }

  return (
    <div className="container-page max-w-3xl py-14">
      <Link to="/" className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-navy-500 hover:text-navy-900">
        <ArrowLeft className="h-3.5 w-3.5" /> Back
      </Link>
      <SectionHeading eyebrow={page.eyebrow} title={page.title} body={page.body} />
      <ul className="mt-6 space-y-2.5">
        {page.points.map((p) => (
          <li key={p} className="flex items-start gap-2 rounded-xl border border-navy-100 bg-white p-3 text-sm text-navy-700 shadow-sm">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" /> {p}
          </li>
        ))}
      </ul>

      {slug === 'bullet-formulas' ? (
        <div className="mt-8">
          <h2 className="text-base font-semibold text-navy-900">Role-specific examples</h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {ROLES.slice(0, 8).map((r) => (
              <div key={r.id} className="rounded-xl border border-navy-100 bg-white p-3">
                <p className="text-xs font-semibold text-navy-900">{r.label}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-navy-500">{r.bullets[0]}</p>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

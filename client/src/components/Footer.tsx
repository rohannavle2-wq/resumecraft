import { Link } from 'react-router-dom';
import { GitHubIcon, InstagramIcon, LinkedInIcon, XIcon } from './SocialIcons';
import { Logo } from './Logo';
import { useConfig } from '../lib/config';
import { useToast } from '../lib/toast';

const columns = [
  {
    title: 'Product',
    links: [
      { to: '/templates', label: 'Resume templates' },
      { to: '/features', label: 'Features' },
      { to: '/pricing', label: 'Pricing' },
      { to: '/dashboard', label: 'My resumes' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { to: '/resources/ats-guide', label: 'ATS guide' },
      { to: '/resources/bullet-formulas', label: 'Bullet formulas' },
      { to: '/resources/faq', label: 'FAQ' },
      { to: '/contact', label: 'Contact us' },
    ],
  },
  {
    title: 'Company',
    links: [
      { to: '/about', label: 'About' },
      { to: '/privacy', label: 'Privacy' },
      { to: '/terms', label: 'Terms' },
    ],
  },
];

export function Footer() {
  const { config } = useConfig();
  const { push } = useToast();
  const social = config?.social ?? { x: '', linkedin: '', instagram: '', github: '' };
  const items = [
    { key: 'x', label: 'X (Twitter)', url: social.x, Icon: XIcon },
    { key: 'linkedin', label: 'LinkedIn', url: social.linkedin, Icon: LinkedInIcon },
    { key: 'instagram', label: 'Instagram', url: social.instagram, Icon: InstagramIcon },
    { key: 'github', label: 'GitHub', url: social.github, Icon: GitHubIcon },
  ];

  return (
    <footer className="mt-24 border-t border-navy-100 bg-navy-50/60">
      <div className="container-page py-12">
        <div className="grid gap-10 md:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div>
            <Logo />
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-navy-500">
              A resume builder for people who would rather spend the hour on their experience than on margins and
              alignment.
            </p>
            <div className="mt-4 flex gap-2">
              {items.map(({ key, label, url, Icon }) =>
                url ? (
                  <a
                    key={key}
                    href={url}
                    target="_blank"
                    rel="noreferrer noopener"
                    aria-label={label}
                    className="grid h-9 w-9 place-items-center rounded-xl border border-navy-200 bg-white text-navy-600 transition hover:border-navy-300 hover:text-navy-900"
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                ) : (
                  <button
                    key={key}
                    onClick={() => push('info', `${label} profile is not set up yet.`, 'Set SOCIAL_' + key.toUpperCase() + '_URL on the server to link it.')}
                    aria-label={`${label} — not configured`}
                    title={`${label}: not configured yet`}
                    className="grid h-9 w-9 place-items-center rounded-xl border border-dashed border-navy-200 bg-white text-navy-300 transition hover:text-navy-500"
                  >
                    <Icon className="h-4 w-4" />
                  </button>
                ),
              )}
            </div>
          </div>
          {columns.map((col) => (
            <div key={col.title}>
              <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-navy-400">{col.title}</h3>
              <ul className="mt-3 space-y-2">
                {col.links.map((l) => (
                  <li key={l.to}>
                    <Link to={l.to} className="text-sm text-navy-600 transition hover:text-navy-900">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-navy-100 pt-6 text-xs text-navy-400 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} ResumeCraft. Built for people applying to real jobs.</p>
          <p>
            Resumes are encrypted at rest ·{' '}
            <Link to="/privacy" className="hover:text-navy-700">
              Privacy
            </Link>{' '}
            ·{' '}
            <Link to="/terms" className="hover:text-navy-700">
              Terms
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}

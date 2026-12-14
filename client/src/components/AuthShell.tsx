import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Check, ShieldCheck } from 'lucide-react';
import { Logo } from './Logo';

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="grid min-h-[calc(100vh-4rem)] lg:grid-cols-[1fr_0.9fr]">
      <div className="flex items-center justify-center px-5 py-12 sm:px-8">
        <div className="w-full max-w-[420px]">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>
          <h1 className="text-2xl font-semibold text-navy-950">{title}</h1>
          {subtitle ? <p className="mt-1.5 text-sm text-navy-500">{subtitle}</p> : null}
          <div className="mt-7">{children}</div>
          {footer ? <div className="mt-6 text-sm text-navy-500">{footer}</div> : null}
        </div>
      </div>

      <aside className="relative hidden overflow-hidden bg-navy-950 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-brand-600/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-12 h-64 w-64 rounded-full bg-navy-500/30 blur-3xl" />
        <Logo light />
        <div className="relative">
          <h2 className="text-2xl font-semibold leading-snug">One page, ten templates, and a PDF that looks like the preview.</h2>
          <ul className="mt-6 space-y-3 text-sm text-navy-200">
            {[
              'Autosave on every change — nothing lost on a refresh',
              'ATS review that names the exact fix',
              'Resume content encrypted at rest',
              'Free plan really downloads, no watermark',
            ].map((t) => (
              <li key={t} className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" /> {t}
              </li>
            ))}
          </ul>
        </div>
        <div className="relative flex items-center gap-2 text-xs text-navy-400">
          <ShieldCheck className="h-4 w-4" /> JWT sessions with rotation · per-user isolation on every query
        </div>
      </aside>
    </div>
  );
}

export function AuthFooterLink({ to, label }: { to: string; label: string }) {
  return (
    <Link to={to} className="link font-medium">
      {label}
    </Link>
  );
}

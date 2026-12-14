import { Link } from 'react-router-dom';
import { ButtonLink } from '../components/ui';

export default function NotFound() {
  return (
    <div className="container-page flex min-h-[60vh] max-w-xl flex-col items-center justify-center py-16 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-600">404</p>
      <h1 className="mt-3 text-3xl font-semibold text-navy-950">This page moved, or never existed</h1>
      <p className="mt-2 text-sm text-navy-500">The link you followed is not a page here. Your resumes are still in the dashboard.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <ButtonLink to="/" variant="brand">
          Home
        </ButtonLink>
        <ButtonLink to="/dashboard" variant="ghost">
          My resumes
        </ButtonLink>
        <Link to="/contact" className="btn-subtle">
          Report a broken link
        </Link>
      </div>
    </div>
  );
}

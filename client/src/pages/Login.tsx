import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { AuthShell } from '../components/AuthShell';
import { Alert, Button, Field, Input } from '../components/ui';
import { useAuth } from '../lib/auth';
import { useConfig } from '../lib/config';
import { ApiClientError } from '../lib/api';

export default function Login() {
  const { login, user } = useAuth();
  const { config } = useConfig();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState<{ message: string; hint?: string } | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const next = params.get('next') || '/dashboard';
  const googleError = params.get('error');
  const google = config?.integrations.google;

  useEffect(() => {
    if (user) navigate(next, { replace: true });
  }, [user, navigate, next]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setFields({});
    try {
      await login(email.trim(), password);
      navigate(next, { replace: true });
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError({ message: err.message, hint: err.hint });
        setFields(err.fields ?? {});
      } else {
        setError({ message: 'Could not sign in. Please try again.' });
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to pick up where you left off."
      footer={
        <p>
          New here?{' '}
          <Link to="/register" className="link font-medium">
            Create an account
          </Link>
        </p>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {googleError ? (
          <Alert tone="error" title="Google sign-in did not complete">
            {googleError === 'google_denied'
              ? 'The Google consent screen was closed before finishing. You can use your email and password instead.'
              : 'Google returned an error we could not complete. Try again, or sign in with your email.'}
          </Alert>
        ) : null}

        <Field label="Email" required error={fields.email} htmlFor="email">
          <Input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            invalid={Boolean(fields.email)}
            required
          />
        </Field>

        <Field label="Password" required error={fields.password} htmlFor="password">
          <div className="relative">
            <Input
              id="password"
              type={show ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Your password"
              invalid={Boolean(fields.password)}
              className="pr-11"
              required
            />
            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-navy-400 hover:bg-navy-50"
              aria-label={show ? 'Hide password' : 'Show password'}
            >
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </Field>

        <div className="flex items-center justify-between">
          <Link to="/forgot-password" className="text-xs font-medium text-brand-700 hover:underline">
            Forgot your password?
          </Link>
        </div>

        {error ? (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800" role="alert">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-medium">{error.message}</p>
              {error.hint ? <p className="mt-0.5 text-xs opacity-80">{error.hint}</p> : null}
            </div>
          </div>
        ) : null}

        <Button type="submit" className="w-full" loading={busy}>
          Sign in
        </Button>
      </form>

      <div className="my-5 flex items-center gap-3 text-xs uppercase tracking-wide text-navy-400">
        <span className="h-px flex-1 bg-navy-100" /> or <span className="h-px flex-1 bg-navy-100" />
      </div>

      {google?.configured ? (
        <a href="/api/auth/google/start" className="btn-ghost w-full">
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden>
            <path fill="#4285F4" d="M23 12.2c0-.8-.1-1.5-.2-2.2H12v4.2h6.2a5.3 5.3 0 0 1-2.3 3.5v2.9h3.7c2.1-2 3.4-4.9 3.4-8.4Z" />
            <path fill="#34A853" d="M12 23c3 0 5.5-1 7.4-2.7l-3.7-2.9c-1 .7-2.3 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2v3a11 11 0 0 0 10 6Z" />
            <path fill="#FBBC05" d="M5.8 14a6.6 6.6 0 0 1 0-4.2V6.9H2A11 11 0 0 0 2 17l3.8-3Z" />
            <path fill="#EA4335" d="M12 5.4c1.6 0 3 .6 4.2 1.7l3.1-3.1A11 11 0 0 0 2 6.9L5.8 10C6.7 7.4 9.1 5.4 12 5.4Z" />
          </svg>
          Continue with Google
        </a>
      ) : (
        <div>
          <button type="button" disabled className="btn-ghost w-full opacity-60" aria-describedby="google-hint">
            <svg className="h-4 w-4 grayscale" viewBox="0 0 24 24" aria-hidden>
              <path fill="currentColor" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.4Z" />
            </svg>
            Continue with Google
          </button>
          <p id="google-hint" className="mt-2 text-xs text-navy-400">
            Google sign-in is not configured on this deployment. {google?.hint}
          </p>
        </div>
      )}

      <div className="mt-6 rounded-xl border border-navy-100 bg-navy-50/70 p-3 text-xs text-navy-600">
        <p className="font-semibold text-navy-800">Demo account</p>
        <p className="mt-0.5">
          <code className="rounded bg-white px-1 py-0.5">demo@resumecraft.app</code> /{' '}
          <code className="rounded bg-white px-1 py-0.5">ResumeDemo2026</code> — three resumes, Premium unlocked.
        </p>
      </div>
    </AuthShell>
  );
}

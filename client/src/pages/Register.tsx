import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, Check, Eye, EyeOff } from 'lucide-react';
import { AuthShell } from '../components/AuthShell';
import { Button, Field, Input } from '../components/ui';
import { useAuth } from '../lib/auth';
import { useConfig } from '../lib/config';
import { useToast } from '../lib/toast';
import { ApiClientError, api, apiPut } from '../lib/api';
import { TEMPLATE_MAP } from '@shared/types';

export default function Register() {
  const { register, user } = useAuth();
  const { config } = useConfig();
  const { push } = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  const templateId = params.get('template');
  const plan = params.get('plan');
  const google = config?.integrations.google;

  useEffect(() => {
    if (user && !busy) navigate('/dashboard', { replace: true });
  }, [user, busy, navigate]);

  const pwOk = password.length >= 8 && /[a-zA-Z]/.test(password) && /[0-9]/.test(password);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setFields({});
    try {
      await register(name.trim(), email.trim(), password);
      if (templateId && TEMPLATE_MAP[templateId]) {
        try {
          const list = await api<{ resumes: { id: string }[] }>('/api/resumes');
          const first = list.resumes[0];
          if (first) {
            const tpl = TEMPLATE_MAP[templateId];
            await apiPut(`/api/resumes/${first.id}`, {
              title: `My ${tpl.name} resume`,
              theme: { templateId: tpl.id, accent: tpl.accent, font: tpl.font, density: tpl.density },
            });
            push('success', 'Account created', `${tpl.name} applied to your first resume.`);
            navigate(`/resume/${first.id}/edit`, { replace: true });
            return;
          }
        } catch (err) {
          if (err instanceof ApiClientError && err.code === 'TEMPLATE_LOCKED') {
            push('info', 'That template needs Pro.', 'Your account is ready — pick a free template to start.');
            navigate('/templates', { replace: true });
            return;
          }
        }
      }
      if (plan) {
        navigate(`/billing?plan=${plan}`, { replace: true });
        return;
      }
      push('success', 'Account created', 'Your first resume is waiting in the dashboard.');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
        setFields(err.fields ?? {});
        if (err.code === 'EMAIL_TAKEN') {
          setFields({ email: 'That email already has an account.' });
        }
      } else {
        setError('Could not create the account. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Free plan: one resume, three templates, PDF export. No card."
      footer={
        <p>
          Already have an account?{' '}
          <Link to="/login" className="link font-medium">
            Sign in
          </Link>
        </p>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field label="Full name" required error={fields.name} htmlFor="name">
          <Input
            id="name"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Aarav Mehta"
            invalid={Boolean(fields.name)}
            required
          />
        </Field>
        <Field label="Work email" required error={fields.email} htmlFor="email">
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
        <Field label="Password" required error={fields.password} htmlFor="password" hint="At least 8 characters, with a letter and a number.">
          <div className="relative">
            <Input
              id="password"
              type={show ? 'text' : 'password'}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a password"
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
        {password ? (
          <p className={`flex items-center gap-1.5 text-xs ${pwOk ? 'text-emerald-600' : 'text-navy-400'}`}>
            <Check className={`h-3.5 w-3.5 ${pwOk ? '' : 'opacity-40'}`} />
            {pwOk ? 'Password meets the requirements' : 'Add 8+ characters with a letter and a number'}
          </p>
        ) : null}

        {error ? (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800" role="alert">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p className="font-medium">{error}</p>
          </div>
        ) : null}

        <Button type="submit" variant="brand" className="w-full" loading={busy}>
          Create account
        </Button>
        <p className="text-center text-[11px] leading-relaxed text-navy-400">
          By creating an account you agree to the{' '}
          <Link to="/terms" className="underline">
            terms
          </Link>{' '}
          and{' '}
          <Link to="/privacy" className="underline">
            privacy policy
          </Link>
          .
        </p>
      </form>

      <div className="my-5 flex items-center gap-3 text-xs uppercase tracking-wide text-navy-400">
        <span className="h-px flex-1 bg-navy-100" /> or <span className="h-px flex-1 bg-navy-100" />
      </div>

      {google?.configured ? (
        <a href="/api/auth/google/start" className="btn-ghost w-full">
          Continue with Google
        </a>
      ) : (
        <div>
          <button type="button" disabled className="btn-ghost w-full opacity-60">
            Continue with Google
          </button>
          <p className="mt-2 text-xs text-navy-400">Not configured on this deployment. {google?.hint}</p>
        </div>
      )}
    </AuthShell>
  );
}

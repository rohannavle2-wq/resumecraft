import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Check } from 'lucide-react';
import { AuthShell } from '../components/AuthShell';
import { Alert, Button, Field, Input } from '../components/ui';
import { useAuth } from '../lib/auth';
import { setAccessToken } from '../lib/api';
import { apiPost, ApiClientError } from '../lib/api';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pwOk = password.length >= 8 && /[a-zA-Z]/.test(password) && /[0-9]/.test(password);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirm) {
      setError('The two passwords do not match.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await apiPost<{ accessToken: string }>('/api/auth/reset-password', { token, password });
      setAccessToken(res.accessToken);
      await refreshUser();
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not reset the password.');
    } finally {
      setBusy(false);
    }
  }

  if (!token) {
    return (
      <AuthShell title="Reset link is incomplete" subtitle="This link has no token in it.">
        <Alert tone="error" title="Request a new link">
          Reset links work once and expire after an hour. Start again from the{' '}
          <Link to="/forgot-password" className="underline">
            forgot password
          </Link>{' '}
          page.
        </Alert>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Choose a new password" subtitle="Signing in again everywhere else is part of the deal.">
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field label="New password" required htmlFor="password" hint="At least 8 characters, with a letter and a number.">
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </Field>
        <Field label="Confirm password" required htmlFor="confirm" error={password && confirm && password !== confirm ? 'Passwords do not match.' : undefined}>
          <Input
            id="confirm"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
          />
        </Field>
        {password ? (
          <p className={`flex items-center gap-1.5 text-xs ${pwOk ? 'text-emerald-600' : 'text-navy-400'}`}>
            <Check className={`h-3.5 w-3.5 ${pwOk ? '' : 'opacity-40'}`} />
            {pwOk ? 'Meets the requirements' : 'Add 8+ characters with a letter and a number'}
          </p>
        ) : null}
        {error ? <Alert tone="error" title="Could not reset">{error}</Alert> : null}
        <Button type="submit" className="w-full" loading={busy} disabled={!pwOk}>
          Set new password
        </Button>
      </form>
    </AuthShell>
  );
}

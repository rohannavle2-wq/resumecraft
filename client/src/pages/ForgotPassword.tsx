import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MailCheck } from 'lucide-react';
import { AuthShell } from '../components/AuthShell';
import { Alert, Button, Field, Input } from '../components/ui';
import { apiPost, ApiClientError } from '../lib/api';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<{ message: string; devResetUrl?: string; devNote?: string; smtpHint?: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await apiPost<{ message: string; devResetUrl?: string; devNote?: string; smtpHint?: string }>(
        '/api/auth/forgot-password',
        { email: email.trim() },
      );
      setSent(res);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not send the reset link.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Reset your password"
      subtitle="We will send a one-hour link to the email on the account."
      footer={
        <p>
          Remembered it?{' '}
          <Link to="/login" className="link font-medium">
            Back to sign in
          </Link>
        </p>
      }
    >
      {sent ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
            <p className="flex items-center gap-2 font-semibold">
              <MailCheck className="h-4 w-4" /> {sent.message}
            </p>
            {sent.devResetUrl ? (
              <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <p className="font-semibold">{sent.devNote}</p>
                <a href={sent.devResetUrl} className="mt-1 block break-all font-mono underline">
                  {sent.devResetUrl}
                </a>
              </div>
            ) : null}
            {sent.smtpHint ? <p className="mt-2 text-xs opacity-80">For real delivery: {sent.smtpHint}</p> : null}
          </div>
          <Link to="/login" className="btn-ghost w-full">
            Back to sign in
          </Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <Field label="Email" required htmlFor="email">
            <Input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </Field>
          {error ? <Alert tone="error" title="Could not send the link">{error}</Alert> : null}
          <Button type="submit" className="w-full" loading={busy}>
            Send reset link
          </Button>
        </form>
      )}
    </AuthShell>
  );
}

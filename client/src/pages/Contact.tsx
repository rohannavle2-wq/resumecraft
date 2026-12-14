import { useState } from 'react';
import { CheckCircle2, Mail, MessageSquare } from 'lucide-react';
import { Alert, Button, Field, Input, Textarea } from '../components/ui';
import { apiPost, ApiClientError } from '../lib/api';
import { useConfig } from '../lib/config';

export default function Contact() {
  const { config } = useConfig();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ message: string; note?: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setFields({});
    try {
      const res = await apiPost<{ message: string; note?: string }>('/api/public/contact', form);
      setDone(res);
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
        setFields(err.fields ?? {});
      } else setError('Could not send the message.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container-page max-w-3xl py-12">
      <h1 className="text-3xl font-semibold text-navy-950">Contact us</h1>
      <p className="mt-2 text-sm text-navy-500">
        Questions, bugs, or a template you wish existed. Every message is stored with a timestamp and read by a person.
      </p>

      <div className="mt-8 grid gap-6 sm:grid-cols-[1.2fr_0.8fr]">
        <div className="card p-5">
          {done ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
              <p className="flex items-center gap-2 font-semibold">
                <CheckCircle2 className="h-4 w-4" /> {done.message}
              </p>
              {done.note ? <p className="mt-1 text-xs opacity-80">{done.note}</p> : null}
              <Button variant="ghost" size="sm" className="mt-3" onClick={() => setDone(null)}>
                Send another
              </Button>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="space-y-3" noValidate>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Your name" required error={fields.name}>
                  <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                </Field>
                <Field label="Email" required error={fields.email}>
                  <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
                </Field>
              </div>
              <Field label="Subject" required error={fields.subject}>
                <Input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} required />
              </Field>
              <Field label="Message" required error={fields.message}>
                <Textarea value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="min-h-[140px]" required />
              </Field>
              {error ? <Alert tone="error" title="Could not send">{error}</Alert> : null}
              <Button type="submit" loading={busy} variant="brand">
                Send message
              </Button>
            </form>
          )}
        </div>

        <div className="space-y-3">
          <div className="card p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-navy-900">
              <Mail className="h-4 w-4 text-brand-600" /> Email delivery
            </p>
            <p className="mt-1.5 text-xs text-navy-500">
              {config?.integrations.smtp.configured
                ? 'Outgoing mail is configured, so replies are sent from the product inbox.'
                : 'This deployment has no SMTP provider, so the team replies manually. Messages are still saved.'}
            </p>
          </div>
          <div className="card p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-navy-900">
              <MessageSquare className="h-4 w-4 text-brand-600" /> Security reports
            </p>
            <p className="mt-1.5 text-xs text-navy-500">
              If you found a vulnerability, say so in the subject line and include the steps to reproduce. Please do not
              test against other people's accounts.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

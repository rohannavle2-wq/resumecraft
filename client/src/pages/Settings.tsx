import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Activity, Download, KeyRound, MonitorSmartphone, ShieldCheck, Trash2, UserRound } from 'lucide-react';
import { Alert, Badge, Button, Field, Input, Modal, PlanBadge } from '../components/ui';
import { useAuth, errorMessage } from '../lib/auth';
import { useToast } from '../lib/toast';
import { api, apiDelete, apiPatch, apiPost, downloadFile, ApiClientError } from '../lib/api';

interface ActivityRow {
  id: string;
  action: string;
  entity?: string;
  at: string;
}

const ACTION_LABELS: Record<string, string> = {
  'auth.login': 'Signed in',
  'auth.logout': 'Signed out',
  'auth.register': 'Account created',
  'auth.password_changed': 'Password changed',
  'auth.password_reset_completed': 'Password reset',
  'auth.login_failed': 'Failed sign-in attempt',
  'account.profile_updated': 'Profile updated',
  'account.deleted': 'Account deleted',
  'resume.created': 'Resume created',
  'resume.deleted': 'Resume deleted',
  'resume.pdf_exported': 'PDF exported',
};

export default function Settings() {
  const { user, refreshUser, setUser, logout } = useAuth();
  const { push } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', headline: '', location: '', phone: '', website: '', linkedin: '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [savingPw, setSavingPw] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);

  const [activity, setActivity] = useState<ActivityRow[]>([]);
  const [sessions, setSessions] = useState<{ id: string; device: string; ip?: string; createdAt: string }[]>([]);
  const [limits, setLimits] = useState<{ resumes: number; resumeLimit: number | null; aiUsed: number; aiLimit: number; aiConfigured: boolean } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name ?? '',
        headline: user.headline ?? '',
        location: user.location ?? '',
        phone: user.phone ?? '',
        website: user.website ?? '',
        linkedin: user.linkedin ?? '',
      });
    }
  }, [user]);

  useEffect(() => {
    api<{ items: ActivityRow[] }>('/api/account/activity').then((r) => setActivity(r.items)).catch(() => undefined);
    api<{ items: { id: string; device: string; ip?: string; createdAt: string }[] }>('/api/account/sessions')
      .then((r) => setSessions(r.items))
      .catch(() => undefined);
    api<{ resumes: number; resumeLimit: number | null; aiUsed: number; aiLimit: number; aiConfigured: boolean }>('/api/account/limits')
      .then(setLimits)
      .catch(() => undefined);
  }, []);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setProfileError(null);
    try {
      const res = await apiPatch<{ user: typeof user }>('/api/auth/me', form);
      if (res.user) setUser({ ...user!, ...res.user });
      push('success', 'Profile saved');
    } catch (err) {
      setProfileError(errorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setSavingPw(true);
    setPwError(null);
    try {
      await apiPost('/api/auth/change-password', pw);
      setPw({ currentPassword: '', newPassword: '' });
      push('success', 'Password changed', 'Other devices were signed out.');
      await refreshUser();
    } catch (err) {
      setPwError(errorMessage(err));
    } finally {
      setSavingPw(false);
    }
  }

  async function deleteAccount() {
    setDeleting(true);
    try {
      await apiDelete('/api/auth/me', { password: deletePassword });
      setConfirmDelete(false);
      await logout();
      navigate('/');
      push('success', 'Account deleted', 'Every resume and session was removed.');
    } catch (err) {
      if (err instanceof ApiClientError && err.fields?.password) push('error', err.fields.password);
      else push('error', errorMessage(err));
    } finally {
      setDeleting(false);
    }
  }

  async function exportData() {
    setExporting(true);
    try {
      await downloadFile('/api/account/export', 'resumecraft-account.json');
      push('success', 'Export downloaded');
    } catch (err) {
      push('error', errorMessage(err));
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="container-page max-w-4xl py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-navy-950">Profile & settings</h1>
          <p className="mt-1 text-sm text-navy-500">Your account, security and activity.</p>
        </div>
        {user ? <PlanBadge plan={user.plan} /> : null}
      </div>

      <div className="mt-7 space-y-5">
        <section className="card p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-navy-900">
            <UserRound className="h-4 w-4 text-brand-600" /> Profile
          </h2>
          <p className="mt-0.5 text-xs text-navy-400">Used to prefill new resumes. Your email is the sign-in identity.</p>
          <form onSubmit={saveProfile} className="mt-4 grid gap-3 sm:grid-cols-2">
            <Field label="Name" required>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </Field>
            <Field label="Email">
              <Input value={user?.email ?? ''} disabled />
            </Field>
            <Field label="Headline" optional>
              <Input value={form.headline} onChange={(e) => setForm({ ...form, headline: e.target.value })} placeholder="Senior Software Engineer" />
            </Field>
            <Field label="Location" optional>
              <Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Bengaluru, India" />
            </Field>
            <Field label="Phone" optional hint="Encrypted at rest.">
              <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </Field>
            <Field label="Website" optional>
              <Input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
            </Field>
            <Field label="LinkedIn" optional>
              <Input value={form.linkedin} onChange={(e) => setForm({ ...form, linkedin: e.target.value })} />
            </Field>
            <div className="flex items-end">
              <Button type="submit" loading={savingProfile}>
                Save profile
              </Button>
            </div>
          </form>
          {profileError ? <p className="mt-2 text-xs font-medium text-red-600">{profileError}</p> : null}
        </section>

        <section className="card p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-navy-900">
            <KeyRound className="h-4 w-4 text-brand-600" /> Password
          </h2>
          {user?.provider === 'google' ? (
            <p className="mt-2 text-sm text-navy-500">This account signs in with Google. Set a password by using “Forgot password”.</p>
          ) : (
            <form onSubmit={changePassword} className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field label="Current password" required>
                <Input type="password" autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} required />
              </Field>
              <Field label="New password" required hint="8+ characters with a letter and a number.">
                <Input type="password" autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} required />
              </Field>
              <div className="sm:col-span-2">
                <Button type="submit" loading={savingPw}>
                  Update password
                </Button>
              </div>
            </form>
          )}
          {pwError ? <p className="mt-2 text-xs font-medium text-red-600">{pwError}</p> : null}
        </section>

        <section className="card p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-navy-900">
            <ShieldCheck className="h-4 w-4 text-brand-600" /> Plan & usage
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-navy-50 p-3">
              <p className="text-xs text-navy-500">Resumes</p>
              <p className="mt-0.5 text-lg font-semibold text-navy-900">
                {limits?.resumes ?? '—'}
                {limits?.resumeLimit ? <span className="text-sm font-normal text-navy-400"> / {limits.resumeLimit}</span> : <span className="text-sm font-normal text-navy-400"> / unlimited</span>}
              </p>
            </div>
            <div className="rounded-xl bg-navy-50 p-3">
              <p className="text-xs text-navy-500">AI calls (24h)</p>
              <p className="mt-0.5 text-lg font-semibold text-navy-900">
                {limits?.aiUsed ?? '—'}
                <span className="text-sm font-normal text-navy-400"> / {limits?.aiLimit ?? '—'}</span>
              </p>
            </div>
            <div className="rounded-xl bg-navy-50 p-3">
              <p className="text-xs text-navy-500">AI provider</p>
              <p className="mt-0.5 text-sm font-semibold text-navy-900">{limits?.aiConfigured ? 'Connected' : 'Not configured'}</p>
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <Link to="/billing" className="btn-ghost text-xs">
              Manage plan
            </Link>
            <Button variant="ghost" size="sm" onClick={exportData} loading={exporting} icon={<Download className="h-3.5 w-3.5" />}>
              Export my data
            </Button>
          </div>
        </section>

        <section className="card p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-navy-900">
            <MonitorSmartphone className="h-4 w-4 text-brand-600" /> Active sessions
          </h2>
          <p className="mt-0.5 text-xs text-navy-400">Refresh tokens rotate on every use; a reused token signs you out everywhere.</p>
          <ul className="mt-3 divide-y divide-navy-100">
            {sessions.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 py-2 text-xs">
                <span className="min-w-0 truncate text-navy-700">{s.device}</span>
                <span className="shrink-0 text-navy-400">{new Date(s.createdAt).toLocaleString()}</span>
              </li>
            ))}
            {sessions.length === 0 ? <li className="py-2 text-xs text-navy-400">No other sessions.</li> : null}
          </ul>
          <Button
            variant="ghost"
            size="sm"
            className="mt-3"
            onClick={async () => {
              await apiPost('/api/account/sessions/revoke-all');
              push('success', 'All sessions signed out', 'Sign in again to continue.');
              await logout();
              navigate('/login');
            }}
          >
            Sign out everywhere
          </Button>
        </section>

        <section className="card p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-navy-900">
            <Activity className="h-4 w-4 text-brand-600" /> Recent activity
          </h2>
          <ul className="mt-3 divide-y divide-navy-100">
            {activity.slice(0, 12).map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 py-2 text-xs">
                <span className="text-navy-700">{ACTION_LABELS[a.action] ?? a.action}</span>
                <span className="shrink-0 text-navy-400">{new Date(a.at).toLocaleString()}</span>
              </li>
            ))}
            {activity.length === 0 ? <li className="py-2 text-xs text-navy-400">Nothing yet.</li> : null}
          </ul>
        </section>

        <section className="card border-red-100 p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-red-700">
            <Trash2 className="h-4 w-4" /> Delete account
          </h2>
          <p className="mt-1 text-xs text-navy-500">
            Removes your user, every resume, every session and reset token. There is no undo — export first if you want a
            copy.
          </p>
          <Button variant="danger" size="sm" className="mt-3" onClick={() => setConfirmDelete(true)}>
            Delete my account
          </Button>
        </section>
      </div>

      <Modal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Delete your account?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
              Cancel
            </Button>
            <Button variant="danger" loading={deleting} onClick={deleteAccount} disabled={user?.provider !== 'google' && !deletePassword}>
              Delete everything
            </Button>
          </>
        }
      >
        <Alert tone="error" title="This cannot be undone">
          Every resume, export history and session is deleted from the database immediately.
        </Alert>
        {user?.provider !== 'google' ? (
          <div className="mt-3">
            <Field label="Confirm with your password" required>
              <Input type="password" value={deletePassword} onChange={(e) => setDeletePassword(e.target.value)} placeholder="Your password" />
            </Field>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

import { SectionHeading } from '../components/ui';
import { useConfig } from '../lib/config';

const sections = [
  {
    h: 'What we store',
    p: 'Your name, email, a bcrypt hash of your password (never the password), your plan, and the resumes you create. Resume bodies and your phone number are encrypted with AES-256-GCM before they are written to the database. Profile photos are stored inside the resume, so they are encrypted with it.',
  },
  {
    h: 'Sessions',
    p: 'Signing in issues a short-lived access token (20 minutes, held in memory in your browser) and a refresh token in an HttpOnly, SameSite=Lax cookie. Refresh tokens are stored only as SHA-256 hashes, rotate on every use, and a reused token revokes every session on the account.',
  },
  {
    h: 'Audit log',
    p: 'Sign-ins, failed sign-ins, password changes, resume creations, deletions, PDF exports and AI calls are logged with a timestamp and IP address for account security. The log is visible to you on the settings page and is deleted with your account.',
  },
  {
    h: 'AI processing',
    p: 'When you press an AI button, the resume content needed for that request is sent from our server to the configured provider (OpenAI or Gemini). We send nothing until you press the button. The provider sees the text of your resume for that request; we log the model, token counts and latency, not the text.',
  },
  {
    h: 'Cookies',
    p: 'One cookie: the refresh token described above. No analytics, no advertising trackers, no third-party scripts on this site.',
  },
  {
    h: 'Deleting your data',
    p: 'Settings → Delete account removes your user row and cascades to resumes, sessions, reset tokens and audit entries. Download an export first if you want a copy of the summary.',
  },
  {
    h: 'Contact',
    p: 'Questions about data handling go through the contact form, and are stored with a timestamp until answered.',
  },
];

export default function Privacy() {
  const { config } = useConfig();
  return (
    <div className="container-page max-w-3xl py-14">
      <SectionHeading eyebrow="Privacy" title="What we store, and why" body={`Last updated ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}.`} />
      <div className="mt-8 space-y-6">
        {sections.map((s) => (
          <section key={s.h}>
            <h2 className="text-base font-semibold text-navy-900">{s.h}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-navy-600">{s.p}</p>
          </section>
        ))}
      </div>
      <p className="mt-8 rounded-xl border border-navy-100 bg-navy-50/60 p-4 text-xs text-navy-500">
        This deployment runs {config?.integrations.smtp.configured ? 'with' : 'without'} an email provider,{' '}
        {config?.integrations.ai.configured ? 'with' : 'without'} an AI provider and{' '}
        {config?.integrations.stripe.configured ? 'with' : 'without'} a payment provider. Any of those would process data
        outside this server; none of them receive anything until you use the feature that needs them.
      </p>
    </div>
  );
}

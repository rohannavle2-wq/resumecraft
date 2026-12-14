import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Loader2, Sparkles } from 'lucide-react';
import { Alert, Badge, Button, SectionHeading } from '../components/ui';
import { useAuth } from '../lib/auth';
import { useConfig } from '../lib/config';
import { useToast } from '../lib/toast';
import { api, apiPost, ApiClientError } from '../lib/api';

const tiers = [
  {
    id: 'free',
    name: 'Free',
    price: 0,
    blurb: 'Finish one resume, download it, no card.',
    features: ['4 basic templates', '1 resume', 'PDF download', 'Live A4 preview', 'Autosave', 'Role-based suggestions'],
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 9,
    blurb: 'For an active search with several applications a week.',
    features: [
      'All 10 templates',
      'Unlimited resumes',
      'AI summary, bullets, grammar',
      'ATS optimisation',
      'Skill suggestions',
      'Font, colour and density controls',
    ],
  },
  {
    id: 'premium',
    name: 'Premium',
    price: 19,
    blurb: 'For the roles you actually want.',
    features: [
      'Everything in Pro',
      'Advanced resume analysis',
      'Job-description tailoring',
      'Cover letter generation',
      'Priority PDF rendering',
    ],
  },
];

export default function Pricing() {
  const { user, refreshUser } = useAuth();
  const { config } = useConfig();
  const { push } = useToast();
  const navigate = useNavigate();
  const [busy, setBusy] = useState<string | null>(null);
  const [status, setStatus] = useState<{ configured: boolean; hint?: string } | null>(null);

  useEffect(() => {
    api<{ configured: boolean; hint?: string }>('/api/billing/status').then(setStatus).catch(() => undefined);
  }, []);

  async function choose(planId: string) {
    if (!user) {
      navigate(`/register?plan=${planId}`);
      return;
    }
    if (planId === 'free') {
      navigate('/dashboard');
      return;
    }
    if (!status?.configured) {
      navigate(`/billing?plan=${planId}`);
      return;
    }
    setBusy(planId);
    try {
      const res = await apiPost<{ url: string }>('/api/billing/checkout', { plan: planId });
      window.location.href = res.url;
    } catch (err) {
      if (err instanceof ApiClientError) push('error', err.message, err.hint);
      else push('error', 'Could not open checkout.');
      setBusy(null);
    }
  }

  return (
    <div className="container-page py-14">
      <SectionHeading
        eyebrow="Pricing"
        title="Simple plans, enforced on the server"
        body="Upgrade when the search gets busy. Every limit below is checked in the API, so nothing depends on the browser behaving."
        center
      />

      {status && !status.configured ? (
        <div className="mx-auto mt-6 max-w-2xl">
          <Alert tone="warn" title="Payments are not connected on this deployment">
            {status.hint} Until then, Pro and Premium can be previewed from the billing page without any charge.
          </Alert>
        </div>
      ) : null}
      {status?.configured ? (
        <div className="mx-auto mt-6 max-w-2xl">
          <Alert tone="info" title="Stripe is connected in test mode">
            Checkout opens Stripe's test page. Use card 4242 4242 4242 4242 with any future date — nothing is charged.
          </Alert>
        </div>
      ) : null}

      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {tiers.map((t) => {
          const current = user?.plan === t.id;
          return (
            <div
              key={t.id}
              className={`relative flex flex-col rounded-2xl border p-6 ${
                t.id === 'pro' ? 'border-brand-200 shadow-lift ring-1 ring-brand-100' : 'border-navy-100 shadow-card'
              }`}
            >
              {t.id === 'pro' ? (
                <span className="absolute -top-3 left-6 rounded-full bg-brand-600 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-white">
                  Most popular
                </span>
              ) : null}
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-navy-900">{t.name}</h2>
                {current ? <Badge tone="green">Current plan</Badge> : null}
              </div>
              <p className="mt-1 text-sm text-navy-500">{t.blurb}</p>
              <p className="mt-5 flex items-baseline gap-1">
                <span className="text-4xl font-semibold tracking-tight text-navy-900">${t.price}</span>
                <span className="text-sm text-navy-500">/month</span>
              </p>
              <ul className="mt-5 flex-1 space-y-2.5 text-sm text-navy-600">
                {t.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                    {f}
                  </li>
                ))}
              </ul>
              <Button
                className="mt-6 w-full"
                variant={t.id === 'pro' ? 'brand' : 'ghost'}
                loading={busy === t.id}
                disabled={current}
                onClick={() => choose(t.id)}
                icon={busy === t.id ? <Loader2 className="h-4 w-4 animate-spin" /> : t.id === 'free' ? undefined : <Sparkles className="h-4 w-4" />}
              >
                {current ? 'You are on this plan' : t.price === 0 ? 'Start free' : `Choose ${t.name}`}
              </Button>
            </div>
          );
        })}
      </div>

      <div className="mt-10 grid gap-4 rounded-2xl border border-navy-100 bg-navy-50/60 p-6 text-sm text-navy-600 sm:grid-cols-3">
        <div>
          <p className="font-semibold text-navy-900">What counts as a resume?</p>
          <p className="mt-1">A saved document with its own template, colours and section order. Duplicates count separately.</p>
        </div>
        <div>
          <p className="font-semibold text-navy-900">AI usage</p>
          <p className="mt-1">Pro includes 200 AI calls a day, Premium 600. Rate limits are per account, not per browser.</p>
        </div>
        <div>
          <p className="font-semibold text-navy-900">Cancelling</p>
          <p className="mt-1">Cancel any time; the plan stays active to the end of the period, then resumes go read-only beyond the free limit.</p>
        </div>
      </div>
    </div>
  );
}

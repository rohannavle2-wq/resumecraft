import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Check, CreditCard, ExternalLink, FlaskConical, Sparkles } from 'lucide-react';
import { Alert, Badge, Button, PlanBadge } from '../components/ui';
import { useAuth } from '../lib/auth';
import { useConfig } from '../lib/config';
import { useToast } from '../lib/toast';
import { api, apiPost, ApiClientError } from '../lib/api';

const PLAN_FEATURES: Record<string, string[]> = {
  free: ['4 basic templates', '1 resume', 'PDF download'],
  pro: ['All 10 templates', 'Unlimited resumes', 'AI summaries, bullets, grammar', 'ATS optimisation'],
  premium: ['Everything in Pro', 'Advanced analysis', 'Job tailoring', 'Cover letters'],
};

export default function Billing() {
  const { user, refreshUser } = useAuth();
  const { config } = useConfig();
  const { push } = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [status, setStatus] = useState<{ configured: boolean; previewMode: boolean; hint?: string; prices: Record<string, { amount: number; configured: boolean }> } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<{ message: string; hint?: string } | null>(null);

  const wanted = params.get('plan');
  const checkout = params.get('checkout');

  useEffect(() => {
    api<typeof status>('/api/billing/status').then(setStatus).catch(() => undefined);
    if (checkout === 'success') {
      push('success', 'Checkout complete', 'Your plan updates as soon as Stripe confirms the payment.');
      void refreshUser();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function startCheckout(plan: string) {
    setBusy(plan);
    setError(null);
    try {
      const res = await apiPost<{ url: string }>('/api/billing/checkout', { plan });
      window.location.href = res.url;
    } catch (err) {
      if (err instanceof ApiClientError) setError({ message: err.message, hint: err.hint });
      setBusy(null);
    }
  }

  async function previewPlan(plan: 'free' | 'pro' | 'premium') {
    setBusy(plan);
    setError(null);
    try {
      await apiPost('/api/billing/preview-plan', { plan });
      await refreshUser();
      push('success', `Plan switched to ${plan}`, 'Preview mode: no payment was taken because Stripe is not connected.');
    } catch (err) {
      if (err instanceof ApiClientError) setError({ message: err.message, hint: err.hint });
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="container-page max-w-4xl py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-navy-950">Plan & billing</h1>
          <p className="mt-1 text-sm text-navy-500">Change plan, see what is included, and how payment is handled here.</p>
        </div>
        {user ? <PlanBadge plan={user.plan} /> : null}
      </div>

      {!config?.integrations.stripe.configured ? (
        <div className="mt-6">
          <Alert tone="warn" title="Payments are not connected on this deployment">
            {config?.integrations.stripe.hint} Until then, plan changes below are labelled preview mode: they switch what
            you can use, and take no money.
          </Alert>
        </div>
      ) : (
        <div className="mt-6">
          <Alert tone="info" title="Stripe is connected in test mode">
            Checkout opens Stripe's test page. Card 4242 4242 4242 4242 with any future date completes it without a charge.
          </Alert>
        </div>
      )}

      {wanted && wanted !== user?.plan ? (
        <p className="mt-4 text-sm text-navy-600">
          You asked for <span className="font-semibold">{wanted}</span> — pick it below to continue.
        </p>
      ) : null}

      <div className="mt-7 grid gap-4 md:grid-cols-3">
        {(['free', 'pro', 'premium'] as const).map((planId) => {
          const current = user?.plan === planId;
          const price = status?.prices?.[planId]?.amount ?? (planId === 'free' ? 0 : planId === 'pro' ? 900 : 1900);
          return (
            <div key={planId} className={`flex flex-col rounded-2xl border p-5 ${current ? 'border-brand-300 ring-1 ring-brand-200' : 'border-navy-100'} bg-white shadow-card`}>
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold capitalize text-navy-900">{planId}</h2>
                {current ? <Badge tone="green">Current</Badge> : null}
              </div>
              <p className="mt-2 text-2xl font-semibold text-navy-900">
                ${(price / 100).toFixed(0)}
                <span className="text-xs font-normal text-navy-400">/mo</span>
              </p>
              <ul className="mt-3 flex-1 space-y-1.5 text-xs text-navy-600">
                {PLAN_FEATURES[planId].map((f) => (
                  <li key={f} className="flex items-start gap-1.5">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" /> {f}
                  </li>
                ))}
              </ul>
              {current ? (
                <Button variant="ghost" size="sm" className="mt-4" disabled>
                  Your current plan
                </Button>
              ) : config?.integrations.stripe.configured ? (
                <Button size="sm" className="mt-4" loading={busy === planId} onClick={() => startCheckout(planId)} icon={<CreditCard className="h-3.5 w-3.5" />}>
                  {planId === 'free' ? 'Manage in Stripe' : `Checkout ${planId}`}
                </Button>
              ) : planId === 'free' ? (
                <Button size="sm" variant="ghost" className="mt-4" loading={busy === planId} onClick={() => previewPlan('free')}>
                  Switch to Free
                </Button>
              ) : (
                <Button size="sm" variant="brand" className="mt-4" loading={busy === planId} onClick={() => previewPlan(planId)} icon={<FlaskConical className="h-3.5 w-3.5" />}>
                  Preview {planId} (no charge)
                </Button>
              )}
            </div>
          );
        })}
      </div>

      {error ? (
        <div className="mt-4">
          <Alert tone="error" title={error.message}>
            {error.hint}
          </Alert>
        </div>
      ) : null}

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <section className="card p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-navy-900">
            <Sparkles className="h-4 w-4 text-brand-600" /> How gating works
          </h2>
          <ul className="mt-2 space-y-1.5 text-xs text-navy-600">
            <li>Resume count and template access are checked in the API on every create and save.</li>
            <li>AI endpoints check the plan before calling the provider, then log the call.</li>
            <li>Downgrading never deletes resumes — extra ones become read-only until you are back within the limit.</li>
          </ul>
        </section>
        <section className="card p-5">
          <h2 className="text-sm font-semibold text-navy-900">Receipts & invoices</h2>
          <p className="mt-2 text-xs text-navy-500">
            {config?.integrations.stripe.configured
              ? 'Invoices are issued by Stripe and emailed to the address on the checkout session.'
              : 'No invoices exist because no payment provider is connected. When Stripe keys are added, checkout receipts come from Stripe.'}
          </p>
          {config?.integrations.stripe.configured ? (
            <a href="https://dashboard.stripe.com/test/payments" target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline">
              Stripe test dashboard <ExternalLink className="h-3 w-3" />
            </a>
          ) : null}
        </section>
      </div>

      <button onClick={() => navigate('/dashboard')} className="mt-6 text-xs font-medium text-navy-500 hover:text-navy-900">
        ← Back to my resumes
      </button>
    </div>
  );
}

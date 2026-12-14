import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Check, Crown, Eye, X } from 'lucide-react';
import { Badge, Button, Modal } from '../components/ui';
import { ResumePreview } from '../components/ResumePreview';
import { useAuth } from '../lib/auth';
import { useConfig } from '../lib/config';
import { useToast } from '../lib/toast';
import { apiPost, ApiClientError } from '../lib/api';
import { DEMO_CONTENT } from '@shared/demo';
import { TEMPLATES, TEMPLATE_MAP, defaultTheme, planAllows, type ResumeTheme, type TemplateDef } from '@shared/types';
import { renderResumeHtml } from '@shared/templates';

function htmlFor(tpl: TemplateDef) {
  const theme: ResumeTheme = {
    ...defaultTheme(),
    templateId: tpl.id,
    accent: tpl.accent,
    font: tpl.font,
    density: tpl.density,
  };
  return renderResumeHtml(DEMO_CONTENT, theme, { baseUrl: '' });
}

export default function Templates() {
  const [params, setParams] = useSearchParams();
  const [preview, setPreview] = useState<TemplateDef | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const { user } = useAuth();
  const { config } = useConfig();
  const { push } = useToast();
  const navigate = useNavigate();

  const selected = params.get('t');
  useEffect(() => {
    if (selected && TEMPLATE_MAP[selected]) setPreview(TEMPLATE_MAP[selected]);
  }, [selected]);

  const htmls = useMemo(() => Object.fromEntries(TEMPLATES.map((t) => [t.id, htmlFor(t)])), []);
  const plan = (user?.plan ?? 'free') as 'free' | 'pro' | 'premium';

  async function useTemplate(tpl: TemplateDef) {
    if (!user) {
      navigate(`/register?template=${tpl.id}`);
      return;
    }
    if (tpl.premium && !planAllows(plan, 'pro')) {
      push('info', `${tpl.name} is a Pro template.`, 'Upgrade from the billing page to apply it, or pick a free template.');
      navigate('/billing?plan=pro');
      return;
    }
    setBusy(tpl.id);
    try {
      const res = await apiPost<{ resume: { id: string } }>('/api/resumes', {
        title: `Untitled ${tpl.name} resume`,
        templateId: tpl.id,
        theme: { templateId: tpl.id, accent: tpl.accent, font: tpl.font, density: tpl.density },
      });
      push('success', 'Resume created', 'Your wizard is ready — every field autosaves.');
      navigate(`/resume/${res.resume.id}/edit`);
    } catch (err) {
      if (err instanceof ApiClientError && err.code === 'PLAN_LIMIT') {
        push('info', err.message, 'Pro gives you unlimited resumes.');
        navigate('/billing?plan=pro');
      } else if (err instanceof ApiClientError && err.code === 'TEMPLATE_LOCKED') {
        push('info', err.message);
        navigate('/billing?plan=pro');
      } else {
        push('error', err instanceof Error ? err.message : 'Could not create the resume.');
      }
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="container-page py-12">
      <div className="max-w-2xl">
        <Badge tone="brand">10 templates</Badge>
        <h1 className="mt-3 text-3xl font-semibold text-navy-950 sm:text-4xl">Pick the one that fits the job</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-navy-500">
          Each preview below is the real template, rendered with a full example resume — not a screenshot. Switch any
          time later without retyping a word.
        </p>
      </div>

      <div className="mt-4 flex flex-wrap gap-2 text-xs text-navy-500">
        <span className="chip bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100">
          <Check className="h-3 w-3" /> 4 free templates
        </span>
        <span className="chip bg-brand-50 text-brand-700 ring-1 ring-brand-100">
          <Crown className="h-3 w-3" /> 6 Pro templates
        </span>
      </div>

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {TEMPLATES.map((tpl) => {
          const locked = tpl.premium && !planAllows(plan, 'pro');
          return (
            <article key={tpl.id} className="group flex flex-col overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-card transition hover:-translate-y-0.5 hover:shadow-lift">
              <div className="relative cursor-pointer bg-navy-50" onClick={() => setPreview(tpl)}>
                <ResumePreview html={htmls[tpl.id]} clipHeight={340} />
                <div className="absolute inset-0 flex items-end justify-center bg-gradient-to-t from-navy-950/50 via-transparent p-3 opacity-0 transition group-hover:opacity-100">
                  <span className="btn bg-white/95 text-navy-900 shadow-sm" role="button">
                    <Eye className="h-4 w-4" /> Full preview
                  </span>
                </div>
                {tpl.premium ? (
                  <span className="absolute right-2 top-2 chip bg-navy-950/80 text-white backdrop-blur">
                    <Crown className="h-3 w-3" /> Pro
                  </span>
                ) : (
                  <span className="absolute right-2 top-2 chip bg-white/90 text-emerald-700 backdrop-blur">Free</span>
                )}
              </div>
              <div className="flex flex-1 flex-col p-4">
                <h2 className="text-sm font-semibold text-navy-900">{tpl.name}</h2>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-navy-500">{tpl.tagline}</p>
                <p className="mt-2 text-[11px] font-medium uppercase tracking-wide text-navy-400">Best for {tpl.bestFor}</p>
                <div className="mt-3 flex items-center gap-2">
                  <Button size="sm" variant={locked ? 'ghost' : 'primary'} loading={busy === tpl.id} onClick={() => useTemplate(tpl)}>
                    {locked ? 'Unlock with Pro' : 'Use this template'}
                  </Button>
                  <button className="text-xs font-medium text-navy-500 hover:text-navy-900" onClick={() => setPreview(tpl)}>
                    Preview
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <Modal
        open={Boolean(preview)}
        onClose={() => {
          setPreview(null);
          if (params.get('t')) {
            params.delete('t');
            setParams(params, { replace: true });
          }
        }}
        title={preview ? `${preview.name} — full preview` : 'Preview'}
        width="max-w-3xl"
        footer={
          preview ? (
            <>
              <button className="btn-ghost" onClick={() => { setPreview(null); }}>
                <X className="h-4 w-4" /> Close
              </button>
              <Button variant="brand" loading={busy === preview.id} onClick={() => preview && useTemplate(preview)} icon={<ArrowRight className="h-4 w-4" />}>
                Use this template
              </Button>
            </>
          ) : null
        }
      >
        {preview ? (
          <div>
            <div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-navy-500">
              <Badge tone={preview.premium ? 'brand' : 'green'}>{preview.premium ? 'Pro template' : 'Free template'}</Badge>
              <span>{preview.tagline}</span>
            </div>
            <div className="overflow-hidden rounded-lg bg-white shadow-lift ring-1 ring-navy-200">
              <ResumePreview html={htmls[preview.id]} markers />
            </div>
            {config && !config.integrations.ai.configured ? (
              <p className="mt-3 text-xs text-navy-400">
                Tip: the AI drafting tools need a provider key on this deployment; the role-based suggestions work either way.
              </p>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

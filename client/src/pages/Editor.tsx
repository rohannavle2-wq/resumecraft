import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Circle,
  Download,
  Eye,
  Loader2,
  Palette,
  Pencil,
  Printer,
  Sparkles,
} from 'lucide-react';
import { Button, PlanBadge, Spinner, Switch } from '../components/ui';
import { ResumePreview } from '../components/ResumePreview';
import { StepCertifications, StepEducation, StepExperience, StepPersonal, StepProjects, StepSkills, StepSummary, type StepProps } from '../components/editor/steps';
import { ReviewPanel, ThemePanel } from '../components/editor/panels';
import { useAuth } from '../lib/auth';
import { useConfig } from '../lib/config';
import { useToast } from '../lib/toast';
import { api, apiPost, apiPut, downloadFile, ApiClientError } from '../lib/api';
import { renderResumeHtml } from '@shared/templates';
import {
  AI_FEATURES,
  TEMPLATE_MAP,
  computeCompletion,
  defaultTheme,
  planAllows,
  type PlanId,
  type ResumeContent,
  type ResumeTheme,
  type SectionKey,
} from '@shared/types';

interface ResumeResponse {
  resume: {
    id: string;
    title: string;
    templateId: string;
    completion: number;
    content: ResumeContent;
    theme: ResumeTheme;
    updatedAt: string;
  };
}

const STEPS = [
  { key: 'personal', label: 'Personal', short: 'Basics' },
  { key: 'summary', label: 'Summary', short: 'Summary' },
  { key: 'experience', label: 'Experience', short: 'Work' },
  { key: 'education', label: 'Education', short: 'Study' },
  { key: 'skills', label: 'Skills', short: 'Skills' },
  { key: 'projects', label: 'Projects', short: 'Projects' },
  { key: 'certifications', label: 'Certifications', short: 'Certs' },
  { key: 'design', label: 'Design', short: 'Design' },
  { key: 'review', label: 'Review & AI', short: 'Review' },
] as const;

type StepKey = (typeof STEPS)[number]['key'];

export default function Editor() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();
  const { config } = useConfig();
  const { push } = useToast();

  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [content, setContent] = useState<ResumeContent | null>(null);
  const [theme, setTheme] = useState<ResumeTheme>(defaultTheme());
  const [title, setTitle] = useState('');
  const [step, setStep] = useState<StepKey>('personal');
  const [status, setStatus] = useState<'saved' | 'dirty' | 'saving' | 'error'>('saved');
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [previewDoc, setPreviewDoc] = useState('');
  const [mobileView, setMobileView] = useState<'edit' | 'preview'>('edit');
  const [downloading, setDownloading] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const lastSavedRef = useRef<string>('');
  const contentRef = useRef<ResumeContent | null>(null);
  contentRef.current = content;
  const themeRef = useRef(theme);
  themeRef.current = theme;
  const titleRef = useRef(title);
  titleRef.current = title;

  const plan = (user?.plan ?? 'free') as PlanId;
  const aiConfigured = config?.integrations.ai.configured ?? false;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api<ResumeResponse>(`/api/resumes/${id}`);
        if (cancelled) return;
        setContent(res.resume.content);
        setTheme({ ...defaultTheme(), ...res.resume.theme });
        setTitle(res.resume.title);
        lastSavedRef.current = JSON.stringify({ title: res.resume.title, content: res.resume.content, theme: res.resume.theme });
        setStatus('saved');
      } catch (err) {
        if (err instanceof ApiClientError && err.status === 404) setNotFound(true);
        else push('error', err instanceof Error ? err.message : 'Could not open that resume.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, push]);

  /* ------------------------------------------------------------ autosave */

  const snapshot = useMemo(
    () => (content ? JSON.stringify({ title, content, theme }) : ''),
    [title, content, theme],
  );

  const save = useCallback(async () => {
    if (!contentRef.current) return;
    const payload = { title: titleRef.current.trim() || 'Untitled resume', content: contentRef.current, theme: themeRef.current };
    setStatus('saving');
    setSaveError(null);
    try {
      await apiPut(`/api/resumes/${id}`, payload);
      lastSavedRef.current = JSON.stringify({ title: titleRef.current, content: contentRef.current, theme: themeRef.current });
      setStatus('saved');
      setSavedAt(new Date());
    } catch (err) {
      setStatus('error');
      setSaveError(err instanceof ApiClientError ? err.message : 'Could not save. Your changes are still here.');
    }
  }, [id]);

  useEffect(() => {
    if (!content || !snapshot) return;
    if (snapshot === lastSavedRef.current) {
      setStatus((s) => (s === 'saving' ? s : 'saved'));
      return;
    }
    setStatus('dirty');
    const t = window.setTimeout(() => void save(), 900);
    return () => window.clearTimeout(t);
  }, [snapshot, content, save]);

  // Warn before leaving with unsaved changes, and flush on tab hide.
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (status === 'dirty' || status === 'saving') {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    const onHide = () => {
      if (document.visibilityState === 'hidden' && contentRef.current) {
        const body = JSON.stringify({ title: titleRef.current || 'Untitled resume', content: contentRef.current, theme: themeRef.current });
        void fetch(`/api/resumes/${id}`, {
          method: 'PUT',
          keepalive: true,
          credentials: 'include',
          headers: { 'content-type': 'application/json' },
          body,
        }).catch(() => undefined);
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, [status, id]);

  /* -------------------------------------------------------------- preview */

  useEffect(() => {
    if (!content) return;
    const t = window.setTimeout(() => {
      setPreviewDoc(renderResumeHtml(content, theme, { baseUrl: '' }));
    }, 110);
    return () => window.clearTimeout(t);
  }, [content, theme]);

  /* ------------------------------------------------------------------ AI */

  const ai = useMemo(
    () => ({
      configured: aiConfigured,
      canUse: (feature: string) => {
        const key = (feature === 'cover-letter' ? 'coverLetter' : feature) as keyof typeof AI_FEATURES;
        const requires = AI_FEATURES[key] ?? 'pro';
        return { ok: planAllows(plan, requires as PlanId), requires };
      },
      run: async (feature: string, payload?: { text?: string; jobDescription?: string }) => {
        const body = { content: contentRef.current, ...(payload ?? {}) };
        return apiPost<Record<string, unknown>>(`/api/ai/${feature}`, body);
      },
    }),
    [aiConfigured, plan],
  );

  const stepProps: StepProps | null = content ? { content, update: (updater) => setContent((c) => (c ? updater(c) : c)), ai } : null;

  /* ---------------------------------------------------------------- print */

  function printResume() {
    if (!content) return;
    const html = renderResumeHtml(content, theme, { baseUrl: '', forPrint: true });
    const frame = document.createElement('iframe');
    frame.setAttribute('aria-hidden', 'true');
    frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
    document.body.appendChild(frame);
    const doc = frame.contentDocument;
    if (!doc) return;
    doc.open();
    doc.write(html);
    doc.close();
    const done = () => {
      frame.contentWindow?.focus();
      frame.contentWindow?.print();
      window.setTimeout(() => frame.remove(), 1500);
    };
    if (doc.readyState === 'complete') window.setTimeout(done, 300);
    else frame.onload = () => window.setTimeout(done, 150);
  }

  async function download() {
    if (!content) return;
    setDownloading(true);
    try {
      const name = (content.personal.fullName || title || 'resume')
        .replace(/[^a-z0-9]+/gi, '-')
        .replace(/^-+|-+$/g, '')
        .toLowerCase();
      await downloadFile(`/api/resumes/${id}/pdf`, `${name || 'resume'}-resumecraft.pdf`);
      push('success', 'PDF downloaded', 'Rendered by the server with this exact template.');
      void refreshUser();
    } catch (err) {
      push('error', err instanceof Error ? err.message : 'Could not generate the PDF.');
    } finally {
      setDownloading(false);
    }
  }

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-navy-50">
        <div className="flex items-center gap-2 text-sm text-navy-500">
          <Spinner /> Opening your resume…
        </div>
      </div>
    );
  }

  if (notFound || !content || !stepProps) {
    return (
      <div className="grid min-h-screen place-items-center bg-navy-50 px-6 text-center">
        <div>
          <h1 className="text-xl font-semibold text-navy-900">That resume is not here</h1>
          <p className="mt-1 text-sm text-navy-500">It may have been deleted, or it belongs to another account.</p>
          <Button className="mt-4" onClick={() => navigate('/dashboard')}>
            Back to my resumes
          </Button>
        </div>
      </div>
    );
  }

  const completion = computeCompletion(content);
  const templateName = TEMPLATE_MAP[theme.templateId]?.name ?? 'Template';
  const stepIndex = STEPS.findIndex((s) => s.key === step);
  const statusLabel =
    status === 'saving' ? 'Saving…' : status === 'dirty' ? 'Unsaved changes' : status === 'error' ? 'Not saved' : savedAt ? `Saved ${savedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'All changes saved';

  return (
    <div className="min-h-screen bg-navy-50">
      <header className="sticky top-0 z-30 border-b border-navy-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-3 px-4 py-2.5 sm:px-6">
          <Link to="/dashboard" className="btn-subtle px-2.5 py-1.5" aria-label="Back to dashboard">
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Dashboard</span>
          </Link>
          <div className="min-w-0 flex-1">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full max-w-md truncate rounded-lg border-0 bg-transparent px-1 py-1 text-sm font-semibold text-navy-900 focus:bg-navy-50 focus:outline-none"
              aria-label="Resume title"
            />
            <div className="flex items-center gap-2 px-1 text-[11px]">
              <span
                className={`inline-flex items-center gap-1 ${
                  status === 'error' ? 'text-red-600' : status === 'saving' ? 'text-navy-400' : status === 'dirty' ? 'text-amber-600' : 'text-emerald-600'
                }`}
                aria-live="polite"
              >
                {status === 'saving' ? <Loader2 className="h-3 w-3 animate-spin" /> : status === 'dirty' ? <Circle className="h-2.5 w-2.5 fill-current" /> : <Check className="h-3 w-3" />}
                {statusLabel}
              </span>
              {saveError ? <span className="truncate text-red-600">{saveError}</span> : null}
              <span className="text-navy-300">·</span>
              <span className="text-navy-400">{templateName}</span>
              <span className="text-navy-300">·</span>
              <span className="text-navy-400">{completion}% complete</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {user ? <PlanBadge plan={user.plan} /> : null}
            <Button variant="ghost" size="sm" onClick={printResume} icon={<Printer className="h-3.5 w-3.5" />}>
              <span className="hidden sm:inline">Print</span>
            </Button>
            <Button variant="brand" size="sm" onClick={download} loading={downloading} icon={<Download className="h-3.5 w-3.5" />}>
              PDF
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1600px] gap-0 lg:grid-cols-[minmax(380px,44%)_1fr]">
        {/* ------------------------------------------------------------ form */}
        <div className={`${mobileView === 'preview' ? 'hidden lg:block' : 'block'} min-w-0 border-r border-navy-100 bg-white`}>
          <div className="sticky top-[60px] z-20 border-b border-navy-100 bg-white/95 px-3 py-2 backdrop-blur">
            <nav className="flex flex-wrap gap-1" aria-label="Resume steps">
              {STEPS.map((s, i) => (
                <button
                  key={s.key}
                  onClick={() => setStep(s.key)}
                  aria-label={`Step ${i + 1}: ${s.label}`}
                  className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                    step === s.key ? 'bg-navy-900 text-white' : 'text-navy-500 hover:bg-navy-50 hover:text-navy-800'
                  }`}
                  aria-current={step === s.key ? 'step' : undefined}
                >
                  <span className={`mr-1.5 text-[10px] ${step === s.key ? 'text-white/60' : 'text-navy-300'}`}>{i + 1}</span>
                  {s.label}
                </button>
              ))}
            </nav>
          </div>

          <div className="px-3 py-4 sm:px-5">
            <AnimatePresence mode="wait">
              <motion.div
                key={step}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16 }}
              >
                {step === 'personal' ? <StepPersonal {...stepProps} /> : null}
                {step === 'summary' ? <StepSummary {...stepProps} /> : null}
                {step === 'experience' ? <StepExperience {...stepProps} /> : null}
                {step === 'education' ? <StepEducation {...stepProps} /> : null}
                {step === 'skills' ? <StepSkills {...stepProps} /> : null}
                {step === 'projects' ? <StepProjects {...stepProps} /> : null}
                {step === 'certifications' ? <StepCertifications {...stepProps} /> : null}
                {step === 'design' ? (
                  <ThemePanel theme={theme} onChange={(patch) => setTheme((t) => ({ ...t, ...patch }))} plan={plan} onUpgrade={() => navigate('/billing?plan=pro')} />
                ) : null}
                {step === 'review' ? (
                  <ReviewPanel
                    content={content}
                    ai={ai}
                    aiHint={config?.integrations.ai.hint ?? 'Set OPENAI_API_KEY or GEMINI_API_KEY on the server.'}
                    onUpgrade={() => navigate('/billing?plan=premium')}
                    onDownload={download}
                    downloading={downloading}
                  />
                ) : null}
              </motion.div>
            </AnimatePresence>

            <div className="mt-6 flex items-center justify-between border-t border-navy-100 pt-4">
              <Button
                variant="ghost"
                size="sm"
                disabled={stepIndex === 0}
                onClick={() => setStep(STEPS[Math.max(0, stepIndex - 1)].key)}
                icon={<ChevronLeft className="h-4 w-4" />}
              >
                Back
              </Button>
              <span className="text-[11px] text-navy-400">
                Step {stepIndex + 1} of {STEPS.length}
              </span>
              {stepIndex === STEPS.length - 1 ? (
                <Button size="sm" variant="brand" onClick={download} loading={downloading} icon={<Download className="h-4 w-4" />}>
                  Download
                </Button>
              ) : (
                <Button size="sm" onClick={() => setStep(STEPS[Math.min(STEPS.length - 1, stepIndex + 1)].key)} icon={<ChevronRight className="h-4 w-4" />}>
                  Next
                </Button>
              )}
            </div>

            <div className="mt-6 rounded-xl border border-navy-100 bg-navy-50/60 p-1.5 lg:hidden">
              <div className="grid grid-cols-2 gap-1">
                <button
                  onClick={() => setMobileView('edit')}
                  className={`rounded-lg px-3 py-2 text-xs font-semibold ${mobileView === 'edit' ? 'bg-white text-navy-900 shadow-sm' : 'text-navy-500'}`}
                >
                  <Pencil className="mr-1 inline h-3.5 w-3.5" /> Edit
                </button>
                <button
                  onClick={() => setMobileView('preview')}
                  className={`rounded-lg px-3 py-2 text-xs font-semibold ${mobileView === 'preview' ? 'bg-white text-navy-900 shadow-sm' : 'text-navy-500'}`}
                >
                  <Eye className="mr-1 inline h-3.5 w-3.5" /> Preview
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* --------------------------------------------------------- preview */}
        <div className={`${mobileView === 'edit' ? 'hidden lg:block' : 'block'} min-w-0 bg-navy-50`}>
          <div className="sticky top-[60px] z-10 flex flex-wrap items-center justify-between gap-2 border-b border-navy-100 bg-navy-50/95 px-4 py-2 backdrop-blur">
            <p className="flex items-center gap-1.5 text-xs font-medium text-navy-600">
              <BadgeCheck className="h-3.5 w-3.5 text-emerald-500" /> Live A4 preview — this is the PDF
            </p>
            <div className="flex items-center gap-3 text-[11px] text-navy-400">
              <span className="hidden sm:inline">{theme.density} · {Math.round(theme.fontScale * 100)}%</span>
              <button onClick={() => setStep('design')} className="flex items-center gap-1 font-medium text-brand-700 hover:underline">
                <Palette className="h-3.5 w-3.5" /> Change design
              </button>
              <button onClick={() => setStep('review')} className="flex items-center gap-1 font-medium text-brand-700 hover:underline">
                <Sparkles className="h-3.5 w-3.5" /> Review
              </button>
            </div>
          </div>
          <div className="px-3 py-4 sm:px-6">
            <div className="mx-auto max-w-[820px]">
              {previewDoc ? (
                <div className="overflow-hidden rounded-lg bg-white shadow-lift ring-1 ring-navy-200">
                  <ResumePreview html={previewDoc} markers />
                </div>
              ) : (
                <div className="skeleton h-[600px] w-full" />
              )}
            </div>
            <p className="mx-auto mt-3 max-w-[820px] text-center text-[11px] text-navy-400">
              Exported at 210 × 297 mm by Chromium on the server, with these exact fonts and colours.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

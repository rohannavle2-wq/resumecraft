import { useState } from 'react';
import { ArrowDown, ArrowUp, Check, Crown, Sparkles, Wand2, X, AlertTriangle, Loader2, FileText, ScanSearch, Target, MessageSquareQuote } from 'lucide-react';
import { Badge, Button, Field, Textarea } from '../ui';
import { TEMPLATES, TEMPLATE_MAP, ACCENT_SWATCHES, SECTION_LABELS, type ResumeContent, type ResumeTheme, type SectionKey, planAllows } from '@shared/types';
import { completionChecklist, computeCompletion } from '@shared/types';

/* ------------------------------------------------------------- theme panel */

export function ThemePanel({
  theme,
  onChange,
  plan,
  onUpgrade,
}: {
  theme: ResumeTheme;
  onChange: (patch: Partial<ResumeTheme>) => void;
  plan: 'free' | 'pro' | 'premium';
  onUpgrade: () => void;
}) {
  const canPro = planAllows(plan, 'pro');
  const order = theme.sectionOrder ?? [];

  function move(index: number, dir: -1 | 1) {
    const next = [...order];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    onChange({ sectionOrder: next });
  }

  return (
    <div className="space-y-5">
      <section className="card p-4">
        <h3 className="text-sm font-semibold text-navy-900">Template</h3>
        <p className="mt-0.5 text-xs text-navy-400">Switch any time — your content stays exactly as it is.</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {TEMPLATES.map((t) => {
            const locked = t.premium && !canPro;
            const active = theme.templateId === t.id;
            return (
              <button
                key={t.id}
                onClick={() => (locked ? onUpgrade() : onChange({ templateId: t.id, ...(theme.accent === TEMPLATE_MAP[theme.templateId]?.accent ? { accent: t.accent } : {}) }))}
                className={`relative rounded-xl border px-2.5 py-2 text-left text-[11px] font-medium transition ${
                  active ? 'border-brand-400 bg-brand-50 text-brand-900 ring-1 ring-brand-200' : 'border-navy-100 bg-white text-navy-600 hover:border-navy-200'
                }`}
                aria-pressed={active}
              >
                <span className="block truncate">{t.name}</span>
                {locked ? (
                  <span className="absolute right-1.5 top-1.5 text-brand-500">
                    <Crown className="h-3 w-3" />
                  </span>
                ) : active ? (
                  <span className="absolute right-1.5 top-1.5 text-brand-600">
                    <Check className="h-3 w-3" />
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </section>

      <section className="card p-4">
        <h3 className="text-sm font-semibold text-navy-900">Accent colour</h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {ACCENT_SWATCHES.map((c) => (
            <button
              key={c}
              onClick={() => onChange({ accent: c })}
              aria-label={`Accent ${c}`}
              className={`h-7 w-7 rounded-full ring-offset-2 transition ${theme.accent.toLowerCase() === c ? 'ring-2 ring-navy-400' : 'ring-1 ring-navy-200 hover:scale-105'}`}
              style={{ backgroundColor: c }}
            />
          ))}
          <label className="flex h-7 cursor-pointer items-center gap-1.5 rounded-full border border-navy-200 px-2 text-[11px] text-navy-600">
            <input type="color" value={theme.accent} onChange={(e) => onChange({ accent: e.target.value })} className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0" />
            Custom
          </label>
        </div>
      </section>

      <section className="card p-4">
        <h3 className="text-sm font-semibold text-navy-900">Typography & density</h3>
        <div className="mt-3 space-y-3">
          <div>
            <p className="label">Font pairing</p>
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-navy-50 p-1">
              {(['sans', 'serif', 'mixed'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => onChange({ font: f })}
                  className={`rounded-lg px-2 py-1.5 text-xs font-medium capitalize transition ${
                    theme.font === f ? 'bg-white text-navy-900 shadow-sm' : 'text-navy-500 hover:text-navy-800'
                  }`}
                >
                  {f === 'mixed' ? 'Serif head' : f}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="label">Density</p>
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-navy-50 p-1">
              {(['compact', 'normal', 'relaxed'] as const).map((d) => (
                <button
                  key={d}
                  onClick={() => onChange({ density: d })}
                  className={`rounded-lg px-2 py-1.5 text-xs font-medium capitalize transition ${
                    theme.density === d ? 'bg-white text-navy-900 shadow-sm' : 'text-navy-500 hover:text-navy-800'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="label flex items-center justify-between">
              Text size <span className="font-normal normal-case text-navy-400">{Math.round(theme.fontScale * 100)}%</span>
            </p>
            <input
              type="range"
              min={0.9}
              max={1.12}
              step={0.01}
              value={theme.fontScale}
              onChange={(e) => onChange({ fontScale: Number(e.target.value) })}
              className="w-full accent-brand-600"
              aria-label="Text size"
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-navy-600">
            <input
              type="checkbox"
              checked={theme.showPhoto}
              onChange={(e) => onChange({ showPhoto: e.target.checked })}
              className="h-3.5 w-3.5 rounded border-navy-300"
            />
            Show profile photo where the template supports it
          </label>
        </div>
      </section>

      <section className="card p-4">
        <h3 className="text-sm font-semibold text-navy-900">Section order</h3>
        <p className="mt-0.5 text-xs text-navy-400">Freshers: put projects above experience.</p>
        <ul className="mt-3 space-y-1.5">
          {order.map((key: SectionKey, i) => (
            <li key={key} className="flex items-center justify-between rounded-lg border border-navy-100 bg-white px-2.5 py-1.5 text-xs text-navy-700">
              <span>{SECTION_LABELS[key]}</span>
              <span className="flex items-center gap-0.5">
                <button onClick={() => move(i, -1)} disabled={i === 0} className="rounded p-1 text-navy-400 hover:bg-navy-50 disabled:opacity-30" aria-label={`Move ${SECTION_LABELS[key]} up`}>
                  <ArrowUp className="h-3 w-3" />
                </button>
                <button onClick={() => move(i, 1)} disabled={i === order.length - 1} className="rounded p-1 text-navy-400 hover:bg-navy-50 disabled:opacity-30" aria-label={`Move ${SECTION_LABELS[key]} down`}>
                  <ArrowDown className="h-3 w-3" />
                </button>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/* ------------------------------------------------------------ review panel */

interface AiGate {
  configured: boolean;
  canUse: (feature: string) => { ok: boolean; requires: string };
  run: (feature: string, payload?: { text?: string; jobDescription?: string }) => Promise<unknown>;
}

function GateNotice({ configured, ok, requires, hint }: { configured: boolean; ok: boolean; requires: string; hint: string }) {
  if (!configured) {
    return (
      <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
        <span className="font-semibold">AI not configured.</span> {hint}
      </p>
    );
  }
  if (!ok) {
    return (
      <p className="mt-2 rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-xs text-brand-800">
        This feature is part of {requires === 'premium' ? 'Premium' : 'Pro'}.
      </p>
    );
  }
  return null;
}

function ResultBox({ children, onDismiss }: { children: React.ReactNode; onDismiss: () => void }) {
  return (
    <div className="relative mt-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 text-sm text-navy-800">
      <button onClick={onDismiss} className="absolute right-2 top-2 rounded p-1 text-navy-400 hover:bg-white" aria-label="Dismiss">
        <X className="h-3.5 w-3.5" />
      </button>
      {children}
    </div>
  );
}

export function ReviewPanel({
  content,
  ai,
  aiHint,
  onUpgrade,
  onDownload,
  downloading,
}: {
  content: ResumeContent;
  ai: AiGate;
  aiHint: string;
  onUpgrade: () => void;
  onDownload: () => void;
  downloading: boolean;
}) {
  const checklist = completionChecklist(content);
  const completion = computeCompletion(content);
  const [ats, setAts] = useState<{ score?: number; issues?: { severity: string; message: string; fix: string }[]; keywordsPresent?: string[]; keywordsMissing?: string[] } | null>(null);
  const [analysis, setAnalysis] = useState<{ overall?: number; scores?: Record<string, number>; strengths?: string[]; improvements?: { priority: string; suggestion: string; where: string }[] } | null>(null);
  const [tailor, setTailor] = useState<{ summary?: string; keywords?: { matched?: string[]; missing?: string[] }; bulletSuggestions?: { original: string; improved: string }[]; gaps?: string[] } | null>(null);
  const [letter, setLetter] = useState<string | null>(null);
  const [jd, setJd] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const atsGate = ai.canUse('ats');
  const analyzeGate = ai.canUse('analyze');
  const tailorGate = ai.canUse('tailor');
  const letterGate = ai.canUse('coverLetter');

  async function run(feature: string, extra?: { jobDescription?: string }) {
    setBusy(feature);
    setError(null);
    try {
      const res = (await ai.run(feature, extra)) as { data?: Record<string, unknown>; text?: string };
      if (feature === 'ats') setAts((res.data ?? {}) as typeof ats);
      if (feature === 'analyze') setAnalysis((res.data ?? {}) as typeof analysis);
      if (feature === 'tailor') setTailor((res.data ?? {}) as typeof tailor);
      if (feature === 'cover-letter') setLetter(res.text ?? '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The AI call failed.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-4">
      <section className="card p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-navy-900">Before you send it</h3>
          <Badge tone={completion >= 80 ? 'green' : completion >= 40 ? 'amber' : 'red'}>{completion}% complete</Badge>
        </div>
        <ul className="mt-3 space-y-1.5">
          {checklist.map((c) => (
            <li key={c.label} className="flex items-center gap-2 text-xs">
              <span className={`grid h-4 w-4 place-items-center rounded-full ${c.done ? 'bg-emerald-100 text-emerald-600' : 'bg-navy-100 text-navy-400'}`}>
                {c.done ? <Check className="h-3 w-3" /> : <X className="h-2.5 w-2.5" />}
              </span>
              <span className={c.done ? 'text-navy-700' : 'text-navy-400'}>{c.label}</span>
            </li>
          ))}
        </ul>
        <Button className="mt-4 w-full" onClick={onDownload} loading={downloading} icon={<FileText className="h-4 w-4" />}>
          Download PDF
        </Button>
      </section>

      <section className="card p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-semibold text-navy-900">
              <ScanSearch className="h-4 w-4 text-brand-600" /> ATS check
            </h3>
            <p className="mt-0.5 text-xs text-navy-400">Headings, keywords, dates and parse risks.</p>
          </div>
          <Button size="sm" variant="brand" loading={busy === 'ats'} disabled={!ai.configured || !atsGate.ok} onClick={() => run('ats')} icon={<Sparkles className="h-3.5 w-3.5" />}>
            Run check
          </Button>
        </div>
        <GateNotice configured={ai.configured} ok={atsGate.ok} requires={atsGate.requires} hint={aiHint} />
        {ats?.score !== undefined ? (
          <div className="mt-3">
            <div className="flex items-center gap-3">
              <span className={`text-2xl font-semibold ${ats.score >= 80 ? 'text-emerald-600' : ats.score >= 60 ? 'text-amber-600' : 'text-red-600'}`}>{ats.score}</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-navy-100">
                <div className={`h-full rounded-full ${ats.score >= 80 ? 'bg-emerald-500' : ats.score >= 60 ? 'bg-amber-500' : 'bg-red-500'}`} style={{ width: `${ats.score}%` }} />
              </div>
            </div>
            <ul className="mt-3 space-y-2">
              {(ats.issues ?? []).map((issue, i) => (
                <li key={i} className="rounded-lg border border-navy-100 bg-white p-2.5 text-xs">
                  <p className="flex items-center gap-1.5 font-semibold">
                    <AlertTriangle className={`h-3.5 w-3.5 ${issue.severity === 'high' ? 'text-red-500' : issue.severity === 'medium' ? 'text-amber-500' : 'text-navy-400'}`} />
                    {issue.message}
                  </p>
                  <p className="mt-1 text-navy-500">
                    <span className="font-medium text-navy-700">Fix:</span> {issue.fix}
                  </p>
                </li>
              ))}
            </ul>
            {ats.keywordsMissing?.length ? (
              <p className="mt-2 text-xs text-navy-500">
                <span className="font-medium text-navy-700">Missing keywords:</span> {ats.keywordsMissing.join(', ')}
              </p>
            ) : null}
          </div>
        ) : null}
      </section>

      <section className="card p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-semibold text-navy-900">
              <Sparkles className="h-4 w-4 text-brand-600" /> Resume analysis
              {planAllows('free', analyzeGate.requires as never) ? null : <Badge tone="brand">Premium</Badge>}
            </h3>
            <p className="mt-0.5 text-xs text-navy-400">Impact, clarity, structure, keywords, credibility.</p>
          </div>
          <Button size="sm" variant={analyzeGate.ok ? 'brand' : 'ghost'} loading={busy === 'analyze'} disabled={!ai.configured || !analyzeGate.ok} onClick={() => run('analyze')} icon={<ScanSearch className="h-3.5 w-3.5" />}>
            Analyse
          </Button>
        </div>
        <GateNotice configured={ai.configured} ok={analyzeGate.ok} requires={analyzeGate.requires} hint={aiHint} />
        {analysis ? (
          <ResultBox onDismiss={() => setAnalysis(null)}>
            <p className="text-xs font-semibold">Overall: {analysis.overall ?? '—'}/100</p>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              {Object.entries(analysis.scores ?? {}).map(([k, v]) => (
                <div key={k} className="rounded-lg bg-white/70 px-2 py-1 text-[11px]">
                  <span className="capitalize text-navy-500">{k}</span> <span className="font-semibold">{v}</span>
                </div>
              ))}
            </div>
            {analysis.improvements?.length ? (
              <ul className="mt-2 space-y-1 text-[11px]">
                {analysis.improvements.slice(0, 4).map((im, i) => (
                  <li key={i}>
                    <span className="font-semibold uppercase text-navy-500">{im.priority}</span> · {im.suggestion} <span className="text-navy-400">({im.where})</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </ResultBox>
        ) : null}
      </section>

      <section className="card p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-semibold text-navy-900">
              <Target className="h-4 w-4 text-brand-600" /> Tailor to a job
              <Badge tone="brand">Premium</Badge>
            </h3>
            <p className="mt-0.5 text-xs text-navy-400">Paste the posting; get matches, rewrites and honest gaps.</p>
          </div>
        </div>
        <Field label="Job description" hint="Paste the whole posting — the more detail, the better the match.">
          <Textarea value={jd} onChange={(e) => setJd(e.target.value)} placeholder="Paste the job description here…" className="min-h-[90px] text-[13px]" />
        </Field>
        <GateNotice configured={ai.configured} ok={tailorGate.ok} requires={tailorGate.requires} hint={aiHint} />
        <div className="mt-2 flex gap-2">
          <Button
            size="sm"
            variant="brand"
            loading={busy === 'tailor'}
            disabled={!ai.configured || !tailorGate.ok || jd.trim().length < 40}
            onClick={() => run('tailor', { jobDescription: jd })}
          >
            Tailor resume
          </Button>
          <Button
            size="sm"
            variant="ghost"
            loading={busy === 'cover-letter'}
            disabled={!ai.configured || !letterGate.ok}
            onClick={() => run('cover-letter', { jobDescription: jd })}
            icon={<MessageSquareQuote className="h-3.5 w-3.5" />}
          >
            Cover letter
          </Button>
        </div>
        {tailor ? (
          <ResultBox onDismiss={() => setTailor(null)}>
            {tailor.summary ? <p className="text-xs leading-relaxed">{tailor.summary}</p> : null}
            {tailor.keywords?.missing?.length ? (
              <p className="mt-2 text-[11px]"><span className="font-semibold">Missing keywords:</span> {tailor.keywords.missing.join(', ')}</p>
            ) : null}
            {tailor.gaps?.length ? (
              <ul className="mt-2 list-inside list-disc text-[11px] text-navy-600">
                {tailor.gaps.map((g, i) => (
                  <li key={i}>{g}</li>
                ))}
              </ul>
            ) : null}
          </ResultBox>
        ) : null}
        {letter ? (
          <ResultBox onDismiss={() => setLetter(null)}>
            <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed">{letter}</pre>
            <Button
              size="sm"
              variant="ghost"
              className="mt-2"
              onClick={() => {
                void navigator.clipboard?.writeText(letter);
              }}
            >
              Copy letter
            </Button>
          </ResultBox>
        ) : null}
      </section>

      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
      ) : null}
    </div>
  );
}

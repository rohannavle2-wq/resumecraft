import { useState } from 'react';
import { Plus, Trash2, ArrowUp, ArrowDown, Wand2, Sparkles, RefreshCw, Check } from 'lucide-react';
import { Button, Field, Input, Textarea } from '../ui';
import type {
  Certification,
  Education,
  Experience,
  Project,
  ResumeContent,
  Skill,
  SkillCategory,
} from '@shared/types';
import { SKILL_LABELS } from '@shared/types';
import { ROLES, detectRole } from '@shared/roles';

export interface StepProps {
  content: ResumeContent;
  update: (updater: (draft: ResumeContent) => ResumeContent) => void;
  ai: {
    configured: boolean;
    canUse: (feature: string) => { ok: boolean; requires: string };
    run: (feature: string, payload?: { text?: string; jobDescription?: string }) => Promise<unknown>;
  };
}

const uid = () => Math.random().toString(36).slice(2, 10);

function SectionCard({
  title,
  hint,
  children,
  right,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
  right?: React.ReactNode;
}) {
  return (
    <section className="card p-4 sm:p-5">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-navy-900">{title}</h3>
          {hint ? <p className="mt-0.5 text-xs text-navy-400">{hint}</p> : null}
        </div>
        {right}
      </div>
      {children}
    </section>
  );
}

export function StepPersonal({ content, update }: StepProps) {
  const p = content.personal;
  const set = (key: keyof typeof p, value: string) =>
    update((d) => ({ ...d, personal: { ...d.personal, [key]: value } }));

  async function onPhoto(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith('image/')) return;
    const dataUrl = await downscale(file, 320);
    update((d) => ({ ...d, personal: { ...d.personal, photo: dataUrl } }));
  }

  return (
    <div className="space-y-4">
      <SectionCard title="Who is this resume for?" hint="This is what appears at the top of the page.">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Full name" required>
            <Input value={p.fullName} onChange={(e) => set('fullName', e.target.value)} placeholder="Aarav Mehta" />
          </Field>
          <Field label="Professional title" required>
            <Input value={p.title} onChange={(e) => set('title', e.target.value)} placeholder="Senior Software Engineer" />
          </Field>
          <Field label="Email">
            <Input type="email" value={p.email} onChange={(e) => set('email', e.target.value)} placeholder="you@example.com" />
          </Field>
          <Field label="Phone">
            <Input value={p.phone} onChange={(e) => set('phone', e.target.value)} placeholder="+91 98200 41123" />
          </Field>
          <Field label="Location">
            <Input value={p.location} onChange={(e) => set('location', e.target.value)} placeholder="Bengaluru, India" />
          </Field>
          <Field label="LinkedIn" optional>
            <Input value={p.linkedin} onChange={(e) => set('linkedin', e.target.value)} placeholder="linkedin.com/in/yourname" />
          </Field>
          <Field label="Portfolio or website" optional>
            <Input value={p.portfolio} onChange={(e) => set('portfolio', e.target.value)} placeholder="yourname.dev" />
          </Field>
        </div>
      </SectionCard>

      <SectionCard title="Profile photo" hint="Optional. Shown on the templates that support a photo.">
        <div className="flex items-center gap-4">
          {p.photo ? (
            <img src={p.photo} alt="Profile" className="h-16 w-16 rounded-xl object-cover ring-1 ring-navy-100" />
          ) : (
            <div className="grid h-16 w-16 place-items-center rounded-xl bg-navy-50 text-xs text-navy-400">None</div>
          )}
          <div className="flex flex-wrap gap-2">
            <label className="btn-ghost cursor-pointer">
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={(e) => void onPhoto(e.target.files?.[0])}
              />
              {p.photo ? 'Replace photo' : 'Upload photo'}
            </label>
            {p.photo ? (
              <Button variant="danger" size="sm" onClick={() => update((d) => ({ ...d, personal: { ...d.personal, photo: undefined } }))}>
                Remove
              </Button>
            ) : null}
          </div>
        </div>
        <p className="mt-2 text-xs text-navy-400">Downsized to 320 px before saving, so it never slows the preview.</p>
      </SectionCard>
    </div>
  );
}

function downscale(file: File, max: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        reject(new Error('no canvas'));
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.86));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('bad image'));
    };
    img.src = url;
  });
}

export function StepSummary({ content, update, ai }: StepProps) {
  const role = detectRole(content.personal.title || '');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showRoles, setShowRoles] = useState(false);

  async function generate() {
    setGenerating(true);
    setError(null);
    try {
      const res = (await ai.run('summary')) as { text?: string };
      if (res?.text) update((d) => ({ ...d, summary: res.text!.trim() }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not generate a summary.');
    } finally {
      setGenerating(false);
    }
  }

  const gate = ai.canUse('summary');

  return (
    <div className="space-y-4">
      <SectionCard
        title="Professional summary"
        hint="Two to four sentences. Lead with the role, then one proof point."
        right={
          <Button
            size="sm"
            variant="brand"
            onClick={generate}
            loading={generating}
            disabled={!ai.configured || !gate.ok}
            icon={<Wand2 className="h-3.5 w-3.5" />}
          >
            Generate with AI
          </Button>
        }
      >
        {!ai.configured ? (
          <p className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            AI is not configured on this deployment. Set OPENAI_API_KEY or GEMINI_API_KEY on the server — the
            suggestions below work without it.
          </p>
        ) : !gate.ok ? (
          <p className="mb-3 rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-xs text-brand-800">
            Summary generation is part of {gate.requires === 'premium' ? 'Premium' : 'Pro'}. You can still write it
            yourself, or start from a suggestion below.
          </p>
        ) : null}

        <Textarea
          value={content.summary}
          onChange={(e) => update((d) => ({ ...d, summary: e.target.value }))}
          placeholder="Senior software engineer with 8 years building payment platforms at scale…"
          className="min-h-[140px]"
          maxLength={4000}
        />
        <div className="mt-2 flex items-center justify-between text-xs text-navy-400">
          <span>{content.summary.trim().split(/\s+/).filter(Boolean).length} words</span>
          <span>{content.summary.length}/4000</span>
        </div>
        {error ? <p className="mt-2 text-xs font-medium text-red-600">{error}</p> : null}
      </SectionCard>

      <SectionCard
        title="Suggested descriptions"
        hint={`Based on “${role.label}”. Edit before you keep it — these are starting points, not your words.`}
        right={
          <Button size="sm" variant="ghost" onClick={() => setShowRoles((v) => !v)}>
            {showRoles ? 'Hide' : 'Browse roles'}
          </Button>
        }
      >
        <div className="space-y-2">
          {role.summaries.map((s, i) => (
            <button
              key={i}
              onClick={() => update((d) => ({ ...d, summary: s }))}
              className="group w-full rounded-xl border border-navy-100 bg-navy-50/50 p-3 text-left text-xs leading-relaxed text-navy-600 transition hover:border-brand-200 hover:bg-white hover:shadow-sm"
            >
              <span className="flex items-start gap-2">
                <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-500" />
                <span>{s}</span>
              </span>
            </button>
          ))}
        </div>
        {showRoles ? (
          <div className="mt-3 max-h-52 overflow-auto rounded-xl border border-navy-100">
            {ROLES.map((r) => (
              <button
                key={r.id}
                onClick={() => update((d) => ({ ...d, summary: r.summaries[0] }))}
                className="block w-full border-b border-navy-50 px-3 py-2 text-left text-xs text-navy-600 last:border-0 hover:bg-navy-50"
              >
                {r.label}
              </button>
            ))}
          </div>
        ) : null}
      </SectionCard>
    </div>
  );
}

/* ------------------------------------------------------------ experience */

function BulletList({
  bullets,
  onChange,
  placeholder,
  max = 20,
}: {
  bullets: string[];
  onChange: (next: string[]) => void;
  placeholder: string;
  max?: number;
}) {
  return (
    <div className="space-y-2">
      {bullets.map((b, i) => (
        <div key={i} className="flex items-start gap-2">
          <span className="mt-2.5 text-[10px] font-semibold text-navy-300">{i + 1}</span>
          <Textarea
            value={b}
            onChange={(e) => {
              const next = [...bullets];
              next[i] = e.target.value;
              onChange(next);
            }}
            placeholder={placeholder}
            className="min-h-[62px] text-[13px]"
            rows={2}
          />
          <button
            onClick={() => onChange(bullets.filter((_, idx) => idx !== i))}
            className="mt-2 rounded-lg p-1.5 text-navy-300 hover:bg-red-50 hover:text-red-500"
            aria-label="Remove bullet"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
      {bullets.length < max ? (
        <button onClick={() => onChange([...bullets, ''])} className="flex items-center gap-1.5 text-xs font-medium text-brand-700 hover:underline">
          <Plus className="h-3.5 w-3.5" /> Add bullet
        </button>
      ) : null}
    </div>
  );
}

export function StepExperience({ content, update, ai }: StepProps) {
  const [improving, setImproving] = useState<string | null>(null);
  const role = detectRole(content.personal.title || '');

  const setExp = (id: string, patch: Partial<Experience>) =>
    update((d) => ({ ...d, experience: d.experience.map((e) => (e.id === id ? { ...e, ...patch } : e)) }));

  function add() {
    update((d) => ({
      ...d,
      experience: [
        ...d.experience,
        { id: uid(), company: '', role: '', start: '', end: '', current: false, location: '', bullets: [''], achievements: [] },
      ],
    }));
  }

  async function improve(entry: Experience) {
    const text = entry.bullets.filter((b) => b.trim()).join('\n');
    if (!text) return;
    setImproving(entry.id);
    try {
      const res = (await ai.run('bullets', { text })) as { text?: string };
      if (res?.text) {
        const next = res.text
          .split('\n')
          .map((l) => l.replace(/^[-•*\d.\s]+/, '').trim())
          .filter(Boolean);
        if (next.length) setExp(entry.id, { bullets: next });
      }
    } catch {
      /* the AI panel surfaces the error */
    } finally {
      setImproving(null);
    }
  }

  const gate = ai.canUse('bullets');

  return (
    <div className="space-y-4">
      {content.experience.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-navy-200 bg-navy-50/40 p-6 text-center">
          <p className="text-sm font-medium text-navy-800">No work experience yet</p>
          <p className="mx-auto mt-1 max-w-sm text-xs text-navy-500">
            Fresher? Skip this and put your projects and education forward — the Student template is built for that.
          </p>
        </div>
      ) : null}

      {content.experience.map((e, index) => (
        <section key={e.id} className="card p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-navy-900">Role {index + 1}</h3>
            <div className="flex items-center gap-1">
              <button
                className="rounded-lg p-1.5 text-navy-400 hover:bg-navy-50 disabled:opacity-30"
                disabled={index === 0}
                onClick={() =>
                  update((d) => {
                    const next = [...d.experience];
                    [next[index - 1], next[index]] = [next[index], next[index - 1]];
                    return { ...d, experience: next };
                  })
                }
                aria-label="Move up"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button
                className="rounded-lg p-1.5 text-navy-400 hover:bg-navy-50 disabled:opacity-30"
                disabled={index === content.experience.length - 1}
                onClick={() =>
                  update((d) => {
                    const next = [...d.experience];
                    [next[index + 1], next[index]] = [next[index], next[index + 1]];
                    return { ...d, experience: next };
                  })
                }
                aria-label="Move down"
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
              <button
                className="rounded-lg p-1.5 text-navy-400 hover:bg-red-50 hover:text-red-500"
                onClick={() => update((d) => ({ ...d, experience: d.experience.filter((x) => x.id !== e.id) }))}
                aria-label="Remove role"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Job title" required>
              <Input value={e.role} onChange={(ev) => setExp(e.id, { role: ev.target.value })} placeholder="Senior Software Engineer" />
            </Field>
            <Field label="Company" required>
              <Input value={e.company} onChange={(ev) => setExp(e.id, { company: ev.target.value })} placeholder="Northwind Commerce" />
            </Field>
            <Field label="Start" hint="e.g. Mar 2021">
              <Input value={e.start} onChange={(ev) => setExp(e.id, { start: ev.target.value })} placeholder="Mar 2021" />
            </Field>
            <Field label="End">
              <div className="flex items-center gap-2">
                <Input
                  value={e.end}
                  onChange={(ev) => setExp(e.id, { end: ev.target.value })}
                  placeholder="Feb 2024"
                  disabled={e.current}
                />
                <label className="flex shrink-0 items-center gap-1.5 text-xs text-navy-600">
                  <input
                    type="checkbox"
                    checked={Boolean(e.current)}
                    onChange={(ev) => setExp(e.id, { current: ev.target.checked, end: ev.target.checked ? '' : e.end })}
                    className="h-3.5 w-3.5 rounded border-navy-300"
                  />
                  Current
                </label>
              </div>
            </Field>
            <Field label="Location" optional>
              <Input value={e.location ?? ''} onChange={(ev) => setExp(e.id, { location: ev.target.value })} placeholder="Bengaluru" />
            </Field>
          </div>

          <div className="mt-4">
            <div className="mb-1.5 flex items-center justify-between">
              <p className="label mb-0">Responsibilities & results</p>
              <button
                onClick={() => improve(e)}
                disabled={!ai.configured || !gate.ok || improving === e.id}
                className="flex items-center gap-1 text-[11px] font-medium text-brand-700 hover:underline disabled:text-navy-300 disabled:no-underline"
                title={!ai.configured ? 'AI is not configured on this server' : !gate.ok ? 'Part of Pro' : 'Rewrite these bullets with AI'}
              >
                {improving === e.id ? <RefreshCw className="h-3 w-3 animate-spin" /> : <Wand2 className="h-3 w-3" />}
                Improve with AI
              </button>
            </div>
            <BulletList
              bullets={e.bullets.length ? e.bullets : ['']}
              onChange={(next) => setExp(e.id, { bullets: next })}
              placeholder="Led a four-engineer team rewriting checkout, cutting p95 latency from 820 ms to 310 ms…"
            />
            <p className="mt-2 text-[11px] italic text-navy-400">Pattern: {role.bullets[0]}</p>
          </div>

          <div className="mt-4">
            <p className="label">Key achievements (optional)</p>
            <BulletList
              bullets={e.achievements}
              onChange={(next) => setExp(e.id, { achievements: next })}
              placeholder="Promoted from Engineer II to Senior in 18 months."
              max={8}
            />
          </div>
        </section>
      ))}

      <Button variant="ghost" onClick={add} icon={<Plus className="h-4 w-4" />} className="w-full">
        Add work experience
      </Button>
    </div>
  );
}

/* ------------------------------------------------------------- education */

export function StepEducation({ content, update }: StepProps) {
  const setEdu = (id: string, patch: Partial<Education>) =>
    update((d) => ({ ...d, education: d.education.map((e) => (e.id === id ? { ...e, ...patch } : e)) }));

  return (
    <div className="space-y-4">
      {content.education.map((e, index) => (
        <section key={e.id} className="card p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-navy-900">Education {index + 1}</h3>
            <button
              className="rounded-lg p-1.5 text-navy-400 hover:bg-red-50 hover:text-red-500"
              onClick={() => update((d) => ({ ...d, education: d.education.filter((x) => x.id !== e.id) }))}
              aria-label="Remove education"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Institution" required>
              <Input value={e.institution} onChange={(ev) => setEdu(e.id, { institution: ev.target.value })} placeholder="NIT Trichy" />
            </Field>
            <Field label="Degree" required>
              <Input value={e.degree} onChange={(ev) => setEdu(e.id, { degree: ev.target.value })} placeholder="B.Tech" />
            </Field>
            <Field label="Field of study">
              <Input value={e.field} onChange={(ev) => setEdu(e.id, { field: ev.target.value })} placeholder="Computer Science" />
            </Field>
            <Field label="Graduation year">
              <Input value={e.year} onChange={(ev) => setEdu(e.id, { year: ev.target.value })} placeholder="2017" />
            </Field>
          </div>
          <div className="mt-3">
            <Field label="Academic achievements" optional>
              <Textarea
                value={e.achievements}
                onChange={(ev) => setEdu(e.id, { achievements: ev.target.value })}
                placeholder="CGPA 8.7/10. Final-year project published at an IEEE workshop."
                className="min-h-[70px] text-[13px]"
              />
            </Field>
          </div>
        </section>
      ))}
      <Button
        variant="ghost"
        className="w-full"
        icon={<Plus className="h-4 w-4" />}
        onClick={() =>
          update((d) => ({
            ...d,
            education: [...d.education, { id: uid(), institution: '', degree: '', field: '', year: '', achievements: '' }],
          }))
        }
      >
        Add education
      </Button>
    </div>
  );
}

/* ---------------------------------------------------------------- skills */

const CATEGORIES: SkillCategory[] = ['technical', 'tool', 'language', 'soft'];

export function StepSkills({ content, update, ai }: StepProps) {
  const [busy, setBusy] = useState(false);
  const [suggestions, setSuggestions] = useState<{ name: string; category: SkillCategory; reason?: string }[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const gate = ai.canUse('skills');

  const byCat = (cat: SkillCategory) => content.skills.filter((s) => s.category === cat);

  const addSkill = (cat: SkillCategory, name = '') =>
    update((d) => ({ ...d, skills: [...d.skills, { id: uid(), name, category: cat, level: 4 }] }));

  const setSkill = (id: string, patch: Partial<Skill>) =>
    update((d) => ({ ...d, skills: d.skills.map((s) => (s.id === id ? { ...s, ...patch } : s)) }));

  async function suggest() {
    setBusy(true);
    setError(null);
    try {
      const res = (await ai.run('skills')) as { skills?: { name: string; category: SkillCategory; reason?: string }[] };
      setSuggestions(res.skills ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not fetch suggestions.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <SectionCard
        title="Skills"
        hint="Grouped by type. The level dots appear on templates that show proficiency."
        right={
          <Button
            size="sm"
            variant="brand"
            onClick={suggest}
            loading={busy}
            disabled={!ai.configured || !gate.ok}
            icon={<Wand2 className="h-3.5 w-3.5" />}
          >
            Suggest with AI
          </Button>
        }
      >
        {!ai.configured ? (
          <p className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            AI suggestions need a provider key. Add skills manually below — the level dots are yours to judge.
          </p>
        ) : !gate.ok ? (
          <p className="mb-3 rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-xs text-brand-800">
            Skill suggestions are part of Pro.
          </p>
        ) : null}
        {error ? <p className="mb-3 text-xs font-medium text-red-600">{error}</p> : null}

        {suggestions?.length ? (
          <div className="mb-4 rounded-xl border border-brand-200 bg-brand-50/60 p-3">
            <p className="text-xs font-semibold text-brand-900">Suggested from your experience</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {suggestions.map((s, i) => {
                const already = content.skills.some((x) => x.name.toLowerCase() === s.name.toLowerCase());
                return (
                  <button
                    key={i}
                    onClick={() => {
                      if (already) return;
                      update((d) => ({ ...d, skills: [...d.skills, { id: uid(), name: s.name, category: s.category, level: 4 }] }));
                      setSuggestions((prev) => prev?.filter((_, idx) => idx !== i) ?? null);
                    }}
                    disabled={already}
                    title={s.reason}
                    className={`chip ${already ? 'bg-white/60 text-navy-400' : 'bg-white text-brand-800 ring-1 ring-brand-200 hover:bg-brand-100'}`}
                  >
                    {already ? <Check className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
                    {s.name}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        <div className="space-y-4">
          {CATEGORIES.map((cat) => (
            <div key={cat}>
              <div className="mb-1.5 flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-navy-500">{SKILL_LABELS[cat]}</p>
                <button onClick={() => addSkill(cat)} className="text-[11px] font-medium text-brand-700 hover:underline">
                  + Add
                </button>
              </div>
              <div className="space-y-1.5">
                {byCat(cat).map((s) => (
                  <div key={s.id} className="flex items-center gap-2 rounded-xl border border-navy-100 bg-white px-2 py-1.5">
                    <input
                      value={s.name}
                      onChange={(e) => setSkill(s.id, { name: e.target.value })}
                      placeholder="Skill name"
                      className="min-w-0 flex-1 border-0 bg-transparent px-1 text-sm text-navy-900 placeholder:text-navy-300 focus:outline-none"
                    />
                    <div className="flex items-center gap-0.5" role="group" aria-label="Skill level">
                      {[1, 2, 3, 4, 5].map((lvl) => (
                        <button
                          key={lvl}
                          onClick={() => setSkill(s.id, { level: s.level === lvl ? 0 : lvl })}
                          aria-label={`Level ${lvl}`}
                          className={`h-2.5 w-2.5 rounded-full transition ${
                            s.level >= lvl ? 'bg-brand-600' : 'bg-navy-200 hover:bg-navy-300'
                          }`}
                        />
                      ))}
                    </div>
                    <button
                      onClick={() => update((d) => ({ ...d, skills: d.skills.filter((x) => x.id !== s.id) }))}
                      className="rounded p-1 text-navy-300 hover:bg-red-50 hover:text-red-500"
                      aria-label={`Remove ${s.name || 'skill'}`}
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
                {byCat(cat).length === 0 ? <p className="text-[11px] text-navy-400">Nothing here yet.</p> : null}
              </div>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

/* -------------------------------------------------------------- projects */

export function StepProjects({ content, update }: StepProps) {
  const setP = (id: string, patch: Partial<Project>) =>
    update((d) => ({ ...d, projects: d.projects.map((p) => (p.id === id ? { ...p, ...patch } : p)) }));

  return (
    <div className="space-y-4">
      {content.projects.map((p, i) => (
        <section key={p.id} className="card p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-navy-900">Project {i + 1}</h3>
            <button
              className="rounded-lg p-1.5 text-navy-400 hover:bg-red-50 hover:text-red-500"
              onClick={() => update((d) => ({ ...d, projects: d.projects.filter((x) => x.id !== p.id) }))}
              aria-label="Remove project"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Project name" required>
              <Input value={p.name} onChange={(e) => setP(p.id, { name: e.target.value })} placeholder="Ledgerlite" />
            </Field>
            <Field label="Link" optional>
              <Input value={p.link} onChange={(e) => setP(p.id, { link: e.target.value })} placeholder="github.com/you/project" />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Technologies" optional>
                <Input value={p.tech} onChange={(e) => setP(p.id, { tech: e.target.value })} placeholder="TypeScript · Postgres · Node" />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field label="What it does and what you did">
                <Textarea
                  value={p.description}
                  onChange={(e) => setP(p.id, { description: e.target.value })}
                  placeholder="Open-source double-entry ledger used in production by four fintechs. Designed the schema and reconciliation CLI."
                  className="min-h-[90px] text-[13px]"
                />
              </Field>
            </div>
          </div>
        </section>
      ))}
      <Button
        variant="ghost"
        className="w-full"
        icon={<Plus className="h-4 w-4" />}
        onClick={() => update((d) => ({ ...d, projects: [...d.projects, { id: uid(), name: '', description: '', tech: '', link: '' }] }))}
      >
        Add project
      </Button>
    </div>
  );
}

/* -------------------------------------------------------- certifications */

export function StepCertifications({ content, update }: StepProps) {
  const setC = (id: string, patch: Partial<Certification>) =>
    update((d) => ({ ...d, certifications: d.certifications.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));

  return (
    <div className="space-y-4">
      {content.certifications.map((c, i) => (
        <section key={c.id} className="card p-4">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-navy-900">Entry {i + 1}</h3>
            <button
              className="rounded-lg p-1.5 text-navy-400 hover:bg-red-50 hover:text-red-500"
              onClick={() => update((d) => ({ ...d, certifications: d.certifications.filter((x) => x.id !== c.id) }))}
              aria-label="Remove certification"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field label="Certification or award" required>
                <Input value={c.name} onChange={(e) => setC(c.id, { name: e.target.value })} placeholder="AWS Certified Solutions Architect" />
              </Field>
            </div>
            <Field label="Issuer">
              <Input value={c.issuer} onChange={(e) => setC(c.id, { issuer: e.target.value })} placeholder="Amazon Web Services" />
            </Field>
            <Field label="Date">
              <Input value={c.date} onChange={(e) => setC(c.id, { date: e.target.value })} placeholder="2023" />
            </Field>
          </div>
        </section>
      ))}
      <Button
        variant="ghost"
        className="w-full"
        icon={<Plus className="h-4 w-4" />}
        onClick={() => update((d) => ({ ...d, certifications: [...d.certifications, { id: uid(), name: '', issuer: '', date: '' }] }))}
      >
        Add certification or award
      </Button>
    </div>
  );
}

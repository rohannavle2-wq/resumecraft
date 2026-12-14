import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Copy,
  Download,
  FileText,
  LayoutTemplate,
  MoreHorizontal,
  PenLine,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Badge, Button, ButtonLink, EmptyState, Modal, PlanBadge, ProgressRing, Spinner } from '../components/ui';
import { ResumePreview } from '../components/ResumePreview';
import { useAuth } from '../lib/auth';
import { useToast } from '../lib/toast';
import { api, apiDelete, apiPost, downloadFile, ApiClientError } from '../lib/api';
import { renderResumeHtml } from '@shared/templates';
import type { ResumeContent, ResumeTheme } from '@shared/types';
import { TEMPLATE_MAP } from '@shared/types';

interface ResumeRow {
  id: string;
  title: string;
  templateId: string;
  completion: number;
  exports: number;
  updatedAt: string;
  createdAt: string;
  content: ResumeContent;
  theme: ResumeTheme;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} d ago`;
  return new Date(iso).toLocaleDateString();
}

export default function Dashboard() {
  const { user, refreshUser } = useAuth();
  const { push } = useToast();
  const navigate = useNavigate();
  const [resumes, setResumes] = useState<ResumeRow[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<ResumeRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [limits, setLimits] = useState<{ resumes: number | null } | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);

  async function load() {
    try {
      const res = await api<{ resumes: ResumeRow[]; limits: { resumes: number | null } }>('/api/resumes');
      setResumes(res.resumes);
      setLimits(res.limits);
    } catch (err) {
      push('error', err instanceof Error ? err.message : 'Could not load your resumes.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    void refreshUser();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const atLimit = limits?.resumes !== null && limits?.resumes !== undefined && (resumes?.length ?? 0) >= limits.resumes;

  async function createResume() {
    setCreating(true);
    try {
      const res = await apiPost<{ resume: { id: string } }>('/api/resumes', { title: 'Untitled resume' });
      navigate(`/resume/${res.resume.id}/edit`);
    } catch (err) {
      if (err instanceof ApiClientError && err.code === 'PLAN_LIMIT') {
        push('info', 'The Free plan includes one resume.', 'Pro unlocks unlimited resumes and all templates.');
        navigate('/billing?plan=pro');
      } else {
        push('error', err instanceof Error ? err.message : 'Could not create a resume.');
      }
    } finally {
      setCreating(false);
    }
  }

  async function duplicate(row: ResumeRow) {
    setMenuFor(null);
    try {
      await apiPost(`/api/resumes/${row.id}/duplicate`);
      push('success', 'Duplicated', `“${row.title}” has a copy.`);
      await load();
    } catch (err) {
      if (err instanceof ApiClientError && err.code === 'PLAN_LIMIT') {
        push('info', 'Duplicating needs another resume slot.', 'Pro includes unlimited resumes.');
      } else {
        push('error', err instanceof Error ? err.message : 'Could not duplicate.');
      }
    }
  }

  async function download(row: ResumeRow) {
    setDownloading(row.id);
    setMenuFor(null);
    try {
      const name = (row.content.personal.fullName || row.title || 'resume')
        .replace(/[^a-z0-9]+/gi, '-')
        .replace(/^-+|-+$/g, '')
        .toLowerCase();
      await downloadFile(`/api/resumes/${row.id}/pdf`, `${name || 'resume'}-resumecraft.pdf`);
      push('success', 'PDF downloaded', 'Rendered on the server from the same template you see.');
      await load();
    } catch (err) {
      push('error', err instanceof Error ? err.message : 'Could not download the PDF.');
    } finally {
      setDownloading(null);
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await apiDelete(`/api/resumes/${toDelete.id}`);
      push('success', 'Resume deleted', 'It is gone from your account.');
      setToDelete(null);
      await load();
    } catch (err) {
      push('error', err instanceof Error ? err.message : 'Could not delete.');
    } finally {
      setDeleting(false);
    }
  }

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const first = user?.name?.split(' ')[0] ?? 'there';

  return (
    <div className="container-page py-8 sm:py-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-navy-500">{greeting}, {first}.</p>
          <h1 className="mt-1 text-2xl font-semibold text-navy-950 sm:text-3xl">My resumes</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-navy-500">
            {user ? <PlanBadge plan={user.plan} /> : null}
            <span>
              {resumes?.length ?? 0} {resumes?.length === 1 ? 'resume' : 'resumes'}
              {limits?.resumes ? ` of ${limits.resumes} on Free` : ''}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <ButtonLink to="/templates" variant="ghost" icon={<LayoutTemplate className="h-4 w-4" />}>
            Browse templates
          </ButtonLink>
          <Button onClick={createResume} loading={creating} icon={<Plus className="h-4 w-4" />} variant="brand">
            Create New Resume
          </Button>
        </div>
      </div>

      {atLimit ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-900">
          <p className="flex items-center gap-2">
            <Sparkles className="h-4 w-4" /> You are on the Free plan limit. Pro adds unlimited resumes, all ten
            templates and the AI tools.
          </p>
          <Link to="/billing?plan=pro" className="btn-brand px-3 py-1.5 text-xs">
            See Pro
          </Link>
        </div>
      ) : null}

      <div className="mt-7">
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="card overflow-hidden">
                <div className="skeleton h-[240px] w-full" />
                <div className="space-y-2 p-4">
                  <div className="skeleton h-4 w-2/3" />
                  <div className="skeleton h-3 w-1/3" />
                </div>
              </div>
            ))}
          </div>
        ) : resumes && resumes.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence initial={false}>
              {resumes.map((row) => (
                <motion.article
                  key={row.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  className="group relative flex flex-col overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-card transition hover:shadow-lift"
                >
                  <Link to={`/resume/${row.id}/edit`} className="relative block bg-navy-50" aria-label={`Edit ${row.title}`}>
                    <ResumePreview html={renderResumeHtml(row.content, row.theme, { baseUrl: '' })} clipHeight={300} />
                    <span className="absolute inset-0 flex items-center justify-center bg-navy-950/0 opacity-0 transition group-hover:bg-navy-950/40 group-hover:opacity-100">
                      <span className="btn bg-white px-3 py-1.5 text-xs text-navy-900 shadow">
                        <PenLine className="h-3.5 w-3.5" /> Edit resume
                      </span>
                    </span>
                  </Link>
                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link to={`/resume/${row.id}/edit`} className="block truncate text-sm font-semibold text-navy-900 hover:underline">
                          {row.title}
                        </Link>
                        <p className="mt-0.5 truncate text-xs text-navy-400">
                          {TEMPLATE_MAP[row.templateId]?.name ?? 'Template'} · edited {timeAgo(row.updatedAt)}
                          {row.exports > 0 ? ` · ${row.exports} export${row.exports === 1 ? '' : 's'}` : ''}
                        </p>
                      </div>
                      <div className="relative">
                        <button
                          onClick={() => setMenuFor(menuFor === row.id ? null : row.id)}
                          className="rounded-lg p-1.5 text-navy-400 hover:bg-navy-50 hover:text-navy-700"
                          aria-label="Resume actions"
                          aria-haspopup="menu"
                          aria-expanded={menuFor === row.id}
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </button>
                        {menuFor === row.id ? (
                          <div className="absolute right-0 z-20 mt-1 w-44 rounded-xl border border-navy-100 bg-white p-1 shadow-lift" role="menu">
                            <button className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-navy-700 hover:bg-navy-50" onClick={() => duplicate(row)}>
                              <Copy className="h-4 w-4" /> Duplicate
                            </button>
                            <button className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-navy-700 hover:bg-navy-50" onClick={() => download(row)}>
                              <Download className="h-4 w-4" /> Download PDF
                            </button>
                            <button className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-red-600 hover:bg-red-50" onClick={() => { setMenuFor(null); setToDelete(row); }}>
                              <Trash2 className="h-4 w-4" /> Delete
                            </button>
                          </div>
                        ) : null}
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <ProgressRing value={row.completion} size={40} />
                        <div className="text-[11px] leading-tight text-navy-500">
                          <p className="font-semibold text-navy-700">
                            {row.completion >= 80 ? 'Ready to send' : row.completion >= 40 ? 'Getting there' : 'Needs content'}
                          </p>
                          <p>{row.completion}% complete</p>
                        </div>
                      </div>
                      <div className="flex gap-1.5">
                        <Link to={`/resume/${row.id}/edit`} className="btn-subtle px-2.5 py-1.5 text-xs">
                          Edit
                        </Link>
                        <button
                          onClick={() => download(row)}
                          className="btn-ghost px-2.5 py-1.5 text-xs"
                          disabled={downloading === row.id}
                          aria-label={`Download ${row.title} as PDF`}
                        >
                          {downloading === row.id ? <Spinner className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.article>
              ))}
            </AnimatePresence>

            <button
              onClick={createResume}
              className="flex min-h-[280px] flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-navy-200 bg-navy-50/40 p-6 text-center transition hover:border-brand-300 hover:bg-brand-50/40"
            >
              <span className="grid h-11 w-11 place-items-center rounded-full bg-white text-brand-600 shadow-sm">
                {creating ? <Spinner className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
              </span>
              <span className="text-sm font-semibold text-navy-800">Create New Resume</span>
              <span className="text-xs text-navy-500">Start with the wizard, pick a template later</span>
            </button>
          </div>
        ) : resumes ? (
          <EmptyState
            title="No resumes yet"
            body="Create your first resume and the wizard will walk you through the seven sections."
            icon={<FileText className="h-5 w-5" />}
            action={
              <Button onClick={createResume} loading={creating} icon={<Plus className="h-4 w-4" />}>
                Create New Resume
              </Button>
            }
          />
        ) : null}
      </div>

      <Modal
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        title="Delete this resume?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setToDelete(null)}>
              Keep it
            </Button>
            <Button variant="danger" loading={deleting} onClick={confirmDelete}>
              Delete permanently
            </Button>
          </>
        }
      >
        <p className="text-sm text-navy-600">
          “{toDelete?.title}” will be removed from your account. This cannot be undone, and any PDF you already downloaded
          still works.
        </p>
      </Modal>
    </div>
  );
}

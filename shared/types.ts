/**
 * ResumeCraft — shared domain types and rules.
 *
 * Imported by both the browser bundle and the API/server PDF renderer so the
 * live preview and the exported PDF are produced from one definition.
 */

export type PlanId = 'free' | 'pro' | 'premium';

export type TemplateId =
  | 'modern'
  | 'minimalist'
  | 'corporate'
  | 'creative'
  | 'student'
  | 'developer'
  | 'analyst'
  | 'marketing'
  | 'executive'
  | 'academic';

export type SkillCategory = 'technical' | 'soft' | 'language' | 'tool';
export type FontChoice = 'sans' | 'serif' | 'mixed';
export type Density = 'compact' | 'normal' | 'relaxed';

export interface Personal {
  fullName: string;
  title: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  portfolio: string;
  /** Optional data-URL avatar. Kept small (client downsizes before saving). */
  photo?: string;
}

export interface Experience {
  id: string;
  company: string;
  role: string;
  start: string;
  end: string;
  current?: boolean;
  location?: string;
  bullets: string[];
  achievements: string[];
}

export interface Education {
  id: string;
  institution: string;
  degree: string;
  field: string;
  year: string;
  achievements: string;
}

export interface Skill {
  id: string;
  name: string;
  category: SkillCategory;
  /** 1–5. 0 hides the indicator. */
  level: number;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  tech: string;
  link: string;
}

export interface Certification {
  id: string;
  name: string;
  issuer: string;
  date: string;
}

export interface ResumeContent {
  personal: Personal;
  summary: string;
  experience: Experience[];
  education: Education[];
  skills: Skill[];
  projects: Project[];
  certifications: Certification[];
}

export interface ResumeTheme {
  templateId: TemplateId;
  /** Hex accent colour. */
  accent: string;
  font: FontChoice;
  /** 0.9 – 1.12 */
  fontScale: number;
  density: Density;
  sectionOrder: SectionKey[];
  showPhoto: boolean;
}

export type SectionKey =
  | 'summary'
  | 'experience'
  | 'education'
  | 'skills'
  | 'projects'
  | 'certifications';

export const SECTION_LABELS: Record<SectionKey, string> = {
  summary: 'Professional Summary',
  experience: 'Work Experience',
  education: 'Education',
  skills: 'Skills',
  projects: 'Projects',
  certifications: 'Certifications & Achievements',
};

export const SKILL_LABELS: Record<SkillCategory, string> = {
  technical: 'Technical',
  soft: 'Soft skills',
  language: 'Languages',
  tool: 'Tools & technologies',
};

export const DEFAULT_ORDER: SectionKey[] = [
  'summary',
  'experience',
  'education',
  'skills',
  'projects',
  'certifications',
];

export interface TemplateDef {
  id: TemplateId;
  name: string;
  tagline: string;
  premium: boolean;
  accent: string;
  header: 'band' | 'split' | 'centered' | 'spine' | 'exec' | 'monogram' | 'block';
  heading: 'rule' | 'bar' | 'caps' | 'numbered' | 'pill';
  /** 'card' puts the aside sections into a tinted card under the header. */
  layout: 'single' | 'card';
  aside?: 'skills' | 'contact-skills';
  skills: 'dots' | 'chips' | 'inline' | 'grid';
  density: Density;
  font: FontChoice;
  /** Short description of what the template is for, shown in the gallery. */
  bestFor: string;
}

export const TEMPLATES: TemplateDef[] = [
  {
    id: 'modern',
    name: 'Modern Professional',
    tagline: 'Accent spine, clean hierarchy, works for any industry',
    premium: false,
    accent: '#4f46e5',
    header: 'spine',
    heading: 'bar',
    layout: 'card',
    aside: 'contact-skills',
    skills: 'dots',
    density: 'normal',
    font: 'sans',
    bestFor: 'General professional roles',
  },
  {
    id: 'minimalist',
    name: 'Minimalist',
    tagline: 'Whitespace first, thin rules, quiet confidence',
    premium: false,
    accent: '#0f172a',
    header: 'split',
    heading: 'caps',
    layout: 'single',
    skills: 'inline',
    density: 'relaxed',
    font: 'sans',
    bestFor: 'Design, product, consulting',
  },
  {
    id: 'corporate',
    name: 'Corporate',
    tagline: 'Navy header band, formal and ATS-safe',
    premium: false,
    accent: '#1e3a8a',
    header: 'band',
    heading: 'rule',
    layout: 'single',
    skills: 'grid',
    density: 'normal',
    font: 'sans',
    bestFor: 'Banking, law, enterprise',
  },
  {
    id: 'creative',
    name: 'Creative',
    tagline: 'Monogram block, bold accent, a little personality',
    premium: true,
    accent: '#7c3aed',
    header: 'monogram',
    heading: 'pill',
    layout: 'single',
    skills: 'chips',
    density: 'normal',
    font: 'mixed',
    bestFor: 'Marketing, design, media',
  },
  {
    id: 'student',
    name: 'Student / Fresher',
    tagline: 'Education and projects up front, no experience needed',
    premium: false,
    accent: '#0d9488',
    header: 'block',
    heading: 'bar',
    layout: 'single',
    skills: 'chips',
    density: 'normal',
    font: 'sans',
    bestFor: 'Graduates and interns',
  },
  {
    id: 'developer',
    name: 'Software Developer',
    tagline: 'Project-first, tech stack chips, timeline notes',
    premium: true,
    accent: '#2563eb',
    header: 'split',
    heading: 'bar',
    layout: 'card',
    aside: 'skills',
    skills: 'chips',
    density: 'compact',
    font: 'sans',
    bestFor: 'Engineering and data roles',
  },
  {
    id: 'analyst',
    name: 'Business Analyst',
    tagline: 'Metrics-led bullets, structured two-level headings',
    premium: true,
    accent: '#0e7490',
    header: 'exec',
    heading: 'rule',
    layout: 'single',
    skills: 'grid',
    density: 'normal',
    font: 'sans',
    bestFor: 'BA, PMO, operations',
  },
  {
    id: 'marketing',
    name: 'Marketing Professional',
    tagline: 'Story-led summary, campaign highlights, warm accent',
    premium: true,
    accent: '#db2777',
    header: 'band',
    heading: 'caps',
    layout: 'single',
    skills: 'chips',
    density: 'normal',
    font: 'mixed',
    bestFor: 'Marketing, growth, comms',
  },
  {
    id: 'executive',
    name: 'Executive',
    tagline: 'Serif authority, wide margins, board-ready',
    premium: true,
    accent: '#111827',
    header: 'exec',
    heading: 'caps',
    layout: 'single',
    skills: 'inline',
    density: 'relaxed',
    font: 'serif',
    bestFor: 'Directors and C-suite',
  },
  {
    id: 'academic',
    name: 'Academic',
    tagline: 'Numbered sections, publication-friendly spacing',
    premium: true,
    accent: '#7c2d12',
    header: 'centered',
    heading: 'numbered',
    layout: 'single',
    skills: 'inline',
    density: 'relaxed',
    font: 'serif',
    bestFor: 'Research and academia',
  },
];

export const TEMPLATE_MAP: Record<string, TemplateDef> = Object.fromEntries(
  TEMPLATES.map((t) => [t.id, t]),
);

/** Templates a free plan may use. Server re-checks this; the UI only mirrors it. */
export const FREE_TEMPLATES: TemplateId[] = TEMPLATES.filter((t) => !t.premium).map((t) => t.id);

export const ACCENT_SWATCHES = [
  '#4f46e5',
  '#2563eb',
  '#0e7490',
  '#0d9488',
  '#16a34a',
  '#ca8a04',
  '#ea580c',
  '#dc2626',
  '#db2777',
  '#7c3aed',
  '#1e3a8a',
  '#111827',
];

export function emptyContent(): ResumeContent {
  return {
    personal: {
      fullName: '',
      title: '',
      email: '',
      phone: '',
      location: '',
      linkedin: '',
      portfolio: '',
    },
    summary: '',
    experience: [],
    education: [],
    skills: [],
    projects: [],
    certifications: [],
  };
}

export function defaultTheme(): ResumeTheme {
  return {
    templateId: 'modern',
    accent: TEMPLATE_MAP.modern.accent,
    font: 'sans',
    fontScale: 1,
    density: 'normal',
    sectionOrder: [...DEFAULT_ORDER],
    showPhoto: true,
  };
}

const filled = (v?: string) => Boolean(v && v.trim().length > 0);

/**
 * Completion percentage. Deliberately generous about "what counts": a field is
 * either filled or it is not, so the number the dashboard shows is explainable.
 */
export function computeCompletion(content: ResumeContent | undefined | null): number {
  if (!content) return 0;
  const p = content.personal ?? ({} as Personal);
  let total = 0;

  const personalFields = [p.fullName, p.title, p.email, p.phone, p.location, p.linkedin, p.portfolio];
  const filledPersonal = personalFields.filter(filled).length;
  total += (filledPersonal / personalFields.length) * 30; // photo is optional and never required

  if (filled(content.summary) && content.summary.trim().length >= 40) total += 10;

  const exp = content.experience ?? [];
  const strongExp = exp.filter(
    (e) => filled(e.company) && filled(e.role) && [...(e.bullets ?? []), ...(e.achievements ?? [])].some(filled),
  ).length;
  if (strongExp >= 1) total += 14;
  if (strongExp >= 2) total += 6; // 20

  if ((content.education ?? []).some((e) => filled(e.institution) && filled(e.degree))) total += 15;

  const skills = (content.skills ?? []).filter((s) => filled(s.name)).length;
  if (skills >= 3) total += 10;
  if (skills >= 6) total += 5; // 15

  if ((content.projects ?? []).some((x) => filled(x.name))) total += 5;
  if ((content.certifications ?? []).some((x) => filled(x.name))) total += 5;

  return Math.min(100, Math.round(total));
}

/** Human labels for the completion checklist shown in the editor. */
export function completionChecklist(content: ResumeContent): { label: string; done: boolean }[] {
  const p = content.personal;
  return [
    { label: 'Name and title', done: filled(p.fullName) && filled(p.title) },
    { label: 'Contact details', done: filled(p.email) && filled(p.phone) && filled(p.location) },
    { label: 'Professional summary', done: filled(content.summary) && content.summary.trim().length >= 40 },
    { label: 'Work experience', done: content.experience.some((e) => filled(e.company) && filled(e.role)) },
    { label: 'Education', done: content.education.some((e) => filled(e.institution)) },
    { label: 'At least 3 skills', done: content.skills.filter((s) => filled(s.name)).length >= 3 },
    { label: 'A project or certification', done: content.projects.some((x) => filled(x.name)) || content.certifications.some((x) => filled(x.name)) },
  ];
}

export const PLAN_LIMITS: Record<PlanId, { resumes: number; ai: number; templates: 'basic' | 'all' }> = {
  free: { resumes: 1, ai: 0, templates: 'basic' },
  pro: { resumes: Infinity, ai: 200, templates: 'all' },
  premium: { resumes: Infinity, ai: 600, templates: 'all' },
};

/** Which AI features each plan unlocks. Server-side truth. */
export const AI_FEATURES = {
  summary: 'pro',
  bullets: 'pro',
  grammar: 'pro',
  skills: 'pro',
  ats: 'pro',
  analyze: 'premium',
  tailor: 'premium',
  coverLetter: 'premium',
} as const;

export type AiFeature = keyof typeof AI_FEATURES;

export const PLAN_RANK: Record<PlanId, number> = { free: 0, pro: 1, premium: 2 };

export function planAllows(plan: PlanId, need: PlanId): boolean {
  return PLAN_RANK[plan] >= PLAN_RANK[need];
}

export function emptyResumeContent(): ResumeContent {
  return emptyContent();
}

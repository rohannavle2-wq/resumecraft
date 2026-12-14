/**
 * Curated, offline role library: suggested summaries, skills and bullet
 * formulas per role. This is what the wizard offers with no AI key configured —
 * it never invents a rule, it just reuses vetted wording patterns.
 */

export interface RoleProfile {
  id: string;
  label: string;
  /** Two ready-to-edit summaries. */
  summaries: string[];
  skills: { technical: string[]; tool: string[]; soft: string[] };
  /** Example bullets in the action-verb + metric pattern. */
  bullets: string[];
  keywords: string[];
}

export const ROLES: RoleProfile[] = [
  {
    id: 'software_developer',
    label: 'Software Developer / Engineer',
    summaries: [
      'Software engineer with hands-on experience building and shipping web applications end to end. Comfortable owning a feature from design through deployment, writing tests, and debugging production issues with the team that owns the system.',
      'Backend-leaning engineer focused on reliable APIs and data flows. Has cut latency and failure rates on live systems, and prefers small, reversible changes backed by monitoring over big rewrites.',
    ],
    skills: {
      technical: ['TypeScript', 'Node.js', 'REST APIs', 'SQL', 'System design', 'Testing'],
      tool: ['Git', 'Docker', 'AWS', 'CI/CD', 'Postman'],
      soft: ['Code review', 'Mentoring', 'Written communication'],
    },
    bullets: [
      'Built and shipped <feature> used by <N> users, cutting <metric> by <X>%.',
      'Reduced <latency/errors> on <service> from <before> to <after> by <specific change>.',
      'Wrote <N> automated tests covering <module>, dropping release regressions by <X>%.',
    ],
    keywords: ['software development', 'API', 'testing', 'deployment', 'code review', 'agile'],
  },
  {
    id: 'business_analyst',
    label: 'Business Analyst',
    summaries: [
      'Business analyst who turns ambiguous stakeholder needs into clear requirements, wireframes and acceptance criteria. Has run discovery workshops, written user stories a development team could build from, and tracked benefits after launch.',
      'Analyst with a bias for measurable outcomes: maps the current process, quantifies the cost of the gap, and specifies the smallest change that closes it.',
    ],
    skills: {
      technical: ['Requirements gathering', 'Process mapping', 'User stories', 'Data analysis', 'SQL', 'UAT'],
      tool: ['Jira', 'Confluence', 'Excel', 'Power BI', 'Visio'],
      soft: ['Stakeholder management', 'Workshop facilitation', 'Clear writing'],
    },
    bullets: [
      'Gathered requirements from <N> stakeholders across <N> teams and delivered a backlog of <N> user stories for <project>.',
      'Mapped <process> and identified <N> handoffs, cutting cycle time from <before> to <after>.',
      'Ran UAT with <N> users, resolving <N> defects before go-live with no critical issues.',
    ],
    keywords: ['requirements', 'stakeholder', 'process improvement', 'UAT', 'gap analysis', 'reporting'],
  },
  {
    id: 'marketing',
    label: 'Marketing Professional',
    summaries: [
      'Marketing generalist with experience across content, paid and lifecycle campaigns. Comfortable owning a channel end to end: plan, execute, measure, and report against pipeline rather than vanity metrics.',
      'Growth-focused marketer who runs experiments with clear hypotheses and reads the data honestly, including when a test fails.',
    ],
    skills: {
      technical: ['Campaign strategy', 'SEO', 'Content marketing', 'Email marketing', 'Paid social', 'Analytics'],
      tool: ['Google Analytics', 'HubSpot', 'Meta Ads', 'Canva', 'Looker Studio'],
      soft: ['Copywriting', 'Cross-team collaboration', 'Budget ownership'],
    },
    bullets: [
      'Ran <channel> campaigns that generated <N> qualified leads at <cost> cost per lead, <X>% below target.',
      'Grew organic traffic from <before> to <after> in <N> months through <specific SEO work>.',
      'Cut cost per acquisition by <X>% by <specific change> while holding conversion rate flat.',
    ],
    keywords: ['campaign', 'lead generation', 'SEO', 'content', 'conversion', 'brand'],
  },
  {
    id: 'sales',
    label: 'Sales Professional',
    summaries: [
      'Sales professional with a track record of building pipeline from cold start and closing mid-market deals. Works a consultative process: qualify early, understand the buying committee, and forecast honestly.',
      'Account executive who consistently exceeds quota by expanding existing accounts and shortening sales cycles with disciplined follow-up.',
    ],
    skills: {
      technical: ['Prospecting', 'Discovery calls', 'Negotiation', 'Forecasting', 'Account planning'],
      tool: ['Salesforce', 'HubSpot', 'LinkedIn Sales Navigator', 'Outreach'],
      soft: ['Relationship building', 'Resilience', 'Presentation'],
    },
    bullets: [
      'Closed <₹/$X> in new business against a <X> quota, ranking <position> of <N> reps.',
      'Built a pipeline of <N> qualified opportunities through <outbound motion> in <N> months.',
      'Grew an existing account from <before> to <after> ARR by <specific expansion>.',
    ],
    keywords: ['quota', 'pipeline', 'prospecting', 'negotiation', 'account management', 'CRM'],
  },
  {
    id: 'finance',
    label: 'Finance / Accounting',
    summaries: [
      'Finance professional with experience in reporting, reconciliation and controls. Comfortable owning a monthly close, explaining variances to non-finance stakeholders, and improving the process behind the numbers.',
      'Analyst who builds models that hold up to scrutiny: documented assumptions, checked arithmetic, and a clear line from driver to outcome.',
    ],
    skills: {
      technical: ['Financial reporting', 'Reconciliation', 'Budgeting', 'Variance analysis', 'Tax compliance', 'Audit support'],
      tool: ['Excel', 'Tally', 'QuickBooks', 'SAP', 'Power BI'],
      soft: ['Attention to detail', 'Stakeholder communication', 'Process discipline'],
    },
    bullets: [
      'Owned the monthly close for <entity>, closing in <N> working days with <N> audit adjustments.',
      'Built a <model/report> covering <₹/$X> of spend, surfacing <X>% in recoverable costs.',
      'Reduced reconciliation time from <before> to <after> by <specific automation or process change>.',
    ],
    keywords: ['reconciliation', 'reporting', 'compliance', 'budget', 'variance', 'audit'],
  },
  {
    id: 'product_manager',
    label: 'Product Manager',
    summaries: [
      'Product manager who ships: turns user research and business goals into a sequenced roadmap, writes specs engineers can act on, and measures whether the release actually moved the metric.',
      'PM with experience across discovery and delivery, comfortable saying no to features that do not serve the strategy.',
    ],
    skills: {
      technical: ['Roadmapping', 'User research', 'A/B testing', 'Prioritisation', 'Spec writing', 'Analytics'],
      tool: ['Jira', 'Figma', 'Amplitude', 'Mixpanel', 'Notion'],
      soft: ['Influence without authority', 'Facilitation', 'Storytelling'],
    },
    bullets: [
      'Shipped <feature> to <N> users, moving <metric> from <before> to <after> in <N> months.',
      'Ran <N> discovery interviews and cut the roadmap from <N> to <N> initiatives with clearer outcomes.',
      'Led a cross-functional team of <N> across design, engineering and marketing to launch <product>.',
    ],
    keywords: ['roadmap', 'discovery', 'prioritisation', 'metrics', 'stakeholders', 'launch'],
  },
  {
    id: 'designer',
    label: 'Designer (UI/UX)',
    summaries: [
      'Product designer who works from user evidence rather than taste alone. Comfortable running research, prototyping in Figma, and handing off components a front-end team can build.',
      'Designer with a systems mindset: builds reusable patterns, documents decisions, and keeps accessibility in the definition of done.',
    ],
    skills: {
      technical: ['User research', 'Wireframing', 'Prototyping', 'Interaction design', 'Design systems', 'Accessibility'],
      tool: ['Figma', 'FigJam', 'Maze', 'Adobe Illustrator'],
      soft: ['Critique', 'Collaboration with engineers', 'Presenting work'],
    },
    bullets: [
      'Redesigned <flow>, cutting task completion time from <before> to <after> in usability tests with <N> participants.',
      'Built a design system of <N> components adopted by <N> product teams.',
      'Raised accessibility from <score> to <score> by fixing contrast, focus order and labels across <N> screens.',
    ],
    keywords: ['user research', 'prototype', 'design system', 'usability', 'accessibility', 'Figma'],
  },
  {
    id: 'data_analyst',
    label: 'Data Analyst / Scientist',
    summaries: [
      'Data analyst who turns messy operational data into decisions. Builds dashboards people actually use, writes SQL that is readable, and states assumptions instead of hiding them.',
      'Analyst with a statistics background, comfortable designing an experiment, checking whether the result is real, and explaining it to a non-technical room.',
    ],
    skills: {
      technical: ['SQL', 'Python', 'Statistics', 'Data modelling', 'Experimentation', 'Data visualisation'],
      tool: ['Power BI', 'Tableau', 'Looker', 'BigQuery', 'dbt'],
      soft: ['Explaining findings', 'Problem framing', 'Documentation'],
    },
    bullets: [
      'Built <N> dashboards used by <N> people weekly, replacing a <N>-hour manual report.',
      'Analysed <dataset> to find <finding>, which led to <decision> worth <value>.',
      'Designed and read out <N> A/B tests, catching <N> false positives before rollout.',
    ],
    keywords: ['SQL', 'dashboard', 'experimentation', 'visualisation', 'forecasting', 'data quality'],
  },
  {
    id: 'operations',
    label: 'Operations / Project Management',
    summaries: [
      'Operations lead who keeps multi-team delivery on track: clear plans, visible risks, and decisions documented where people can find them.',
      'Project manager with experience in process design and vendor coordination, comfortable owning a timeline and escalating early rather than late.',
    ],
    skills: {
      technical: ['Project planning', 'Process design', 'Risk management', 'Vendor management', 'SOP writing'],
      tool: ['Jira', 'Asana', 'Excel', 'Notion', 'Power BI'],
      soft: ['Coordination', 'Negotiation', 'Clear reporting'],
    },
    bullets: [
      'Delivered <project> across <N> teams on a <N>-week timeline with <X>% budget variance.',
      'Redesigned <process>, cutting turnaround from <before> to <after>.',
      'Managed <N> vendors and renegotiated contracts, saving <₹/$X> annually.',
    ],
    keywords: ['project delivery', 'process improvement', 'risk', 'vendors', 'SOP', 'timeline'],
  },
  {
    id: 'hr',
    label: 'HR / People',
    summaries: [
      'People professional covering hiring, onboarding and employee relations. Comfortable running a full recruitment cycle and improving the parts candidates complain about.',
      'HR generalist with experience in policy, compliance and engagement, and a habit of measuring whether an initiative changed anything.',
    ],
    skills: {
      technical: ['Recruitment', 'Onboarding', 'Employee relations', 'HR policy', 'Performance reviews'],
      tool: ['Zoho People', 'Darwinbox', 'Excel', 'LinkedIn Recruiter'],
      soft: ['Confidentiality', 'Coaching', 'Conflict resolution'],
    },
    bullets: [
      'Hired <N> roles in <N> months, reducing time to hire from <before> to <after>.',
      'Redesigned onboarding, lifting 30-day new-hire satisfaction from <before> to <after>.',
      'Ran <N> engagement initiatives and cut voluntary attrition from <X>% to <Y>%.',
    ],
    keywords: ['recruitment', 'onboarding', 'engagement', 'policy', 'performance', 'retention'],
  },
  {
    id: 'fresher',
    label: 'Fresher / Student',
    summaries: [
      'Final-year <degree> student with project experience in <area>. Comfortable picking up new tools quickly, and looking for a first role where I can contribute to a real product from day one.',
      'Recent graduate with strong fundamentals in <subject> and hands-on project work, including <project>. Used to working in teams, presenting findings, and asking questions early.',
    ],
    skills: {
      technical: ['Programming fundamentals', 'Data structures', 'Problem solving', 'Documentation'],
      tool: ['Git', 'VS Code', 'Excel', 'Figma'],
      soft: ['Teamwork', 'Time management', 'Willingness to learn'],
    },
    bullets: [
      'Built <project> as part of a <N>-person team, using <technologies>, presented to <audience>.',
      'Completed <course/certification> covering <topics>, ranked <position> in <batch>.',
      'Organised <event/activity> for <N> participants, managing <specific responsibility>.',
    ],
    keywords: ['project', 'internship', 'coursework', 'teamwork', 'learning', 'fundamentals'],
  },
  {
    id: 'executive',
    label: 'Executive / Leadership',
    summaries: [
      'P&L owner with experience leading teams of <N> across <functions>. Has grown revenue from <before> to <after> while improving margin, and builds operating rhythms that survive their own absence.',
      'Business leader who sets direction, hires well, and holds the organisation to a small number of measurable priorities.',
    ],
    skills: {
      technical: ['P&L management', 'Strategy', 'Organisational design', 'Board reporting', 'M&A support'],
      tool: ['Excel', 'Power BI', 'Salesforce', 'Board portals'],
      soft: ['Executive communication', 'Coaching', 'Decision making'],
    },
    bullets: [
      'Grew revenue from <₹/$X> to <Y> over <N> years while holding EBITDA margin at <X>%.',
      'Led a team of <N> across <N> functions, cutting attrition from <X>% to <Y>%.',
      'Owned <transformation/programme> that reduced cost base by <₹/$X> annually.',
    ],
    keywords: ['P&L', 'strategy', 'leadership', 'growth', 'margin', 'governance'],
  },
];

export const ROLE_MAP: Record<string, RoleProfile> = Object.fromEntries(ROLES.map((r) => [r.id, r]));

/** Maps a free-text job title onto the closest curated role. */
export function detectRole(title: string): RoleProfile {
  const t = (title || '').toLowerCase();
  const rules: [RegExp, string][] = [
    [/marketing|growth|content|brand|seo|campaign/i, 'marketing'],
    [/sales|account executive|business development|bdm/i, 'sales'],
    [/finance|account|audit|tax|controller/i, 'finance'],
    [/hr\b|people|talent|recruit/i, 'hr'],
    [/design|ux|ui\b/i, 'designer'],
    [/data|analytics|scientist|ml\b/i, 'data_analyst'],
    [/product manager|product owner|pm\b/i, 'product_manager'],
    [/analyst|business analyst|ba\b/i, 'business_analyst'],
    [/operation|project manager|programme|program manager|delivery/i, 'operations'],
    [/ceo|cto|cfo|coo|director|vp\b|vice president|head of|chief|president|engineering manager/i, 'executive'],
    [/engineer|developer|programmer|sde|full ?stack|backend|frontend/i, 'software_developer'],
    [/student|fresher|graduate|intern|trainee/i, 'fresher'],
  ];
  for (const [re, id] of rules) if (re.test(t)) return ROLE_MAP[id];
  return ROLE_MAP.software_developer;
}

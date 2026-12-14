/**
 * Sample content used by the landing-page mockups, the template gallery and the
 * seeded demo account. One source, so all three show the same person and the
 * product looks coherent.
 */
import { ResumeContent } from './types';

export const DEMO_CONTENT: ResumeContent = {
  personal: {
    fullName: 'Aarav Mehta',
    title: 'Senior Software Engineer',
    email: 'aarav.mehta@example.com',
    phone: '+91 98200 41123',
    location: 'Bengaluru, India',
    linkedin: 'linkedin.com/in/aaravmehta',
    portfolio: 'aaravmehta.dev',
  },
  summary:
    'Senior software engineer with 8 years building payment and marketplace platforms at scale. Led the rewrite of a checkout service handling ₹420 crore a month, cutting p95 latency by 62% and checkout failures by a third. Comfortable across the stack, happiest owning a system end to end and mentoring the engineers around it.',
  experience: [
    {
      id: 'e1',
      company: 'Northwind Commerce',
      role: 'Senior Software Engineer',
      start: 'Mar 2021',
      end: '',
      current: true,
      location: 'Bengaluru',
      bullets: [
        'Led a four-engineer team rewriting the checkout service to an event-driven design, cutting p95 latency from 820 ms to 310 ms across 2.4M monthly orders.',
        'Reduced payment failures by 31% by adding idempotent retries and a fallback gateway, recovering roughly ₹9 crore in previously abandoned carts per quarter.',
        'Introduced contract tests and a staged rollout process that took release-related incidents from nine per quarter to one.',
      ],
      achievements: [
        'Promoted from Engineer II to Senior in 18 months.',
        'Owned the platform migration to Postgres 15 with zero downtime during peak sale week.',
      ],
    },
    {
      id: 'e2',
      company: 'Bluewave Labs',
      role: 'Software Engineer',
      start: 'Jul 2017',
      end: 'Feb 2021',
      location: 'Pune',
      bullets: [
        'Built the customer-facing order tracking API used by three mobile clients, serving 40K requests an hour at peak.',
        'Cut cloud spend by 22% by right-sizing instances and moving batch jobs to spot capacity.',
        'Wrote the on-call runbook still used by the team, reducing mean time to recovery from 48 to 19 minutes.',
      ],
      achievements: ['Won the internal engineering excellence award in 2019 for reliability work.'],
    },
  ],
  education: [
    {
      id: 'ed1',
      institution: 'National Institute of Technology, Trichy',
      degree: 'B.Tech',
      field: 'Computer Science and Engineering',
      year: '2017',
      achievements: 'CGPA 8.7/10. Final-year project on distributed rate limiting, published at an IEEE workshop.',
    },
  ],
  skills: [
    { id: 's1', name: 'TypeScript', category: 'technical', level: 5 },
    { id: 's2', name: 'Node.js', category: 'technical', level: 5 },
    { id: 's3', name: 'PostgreSQL', category: 'technical', level: 4 },
    { id: 's4', name: 'System design', category: 'technical', level: 5 },
    { id: 's5', name: 'React', category: 'technical', level: 4 },
    { id: 's6', name: 'Docker & Kubernetes', category: 'tool', level: 4 },
    { id: 's7', name: 'AWS', category: 'tool', level: 4 },
    { id: 's8', name: 'Terraform', category: 'tool', level: 3 },
    { id: 's9', name: 'English', category: 'language', level: 5 },
    { id: 's10', name: 'Hindi', category: 'language', level: 5 },
    { id: 's11', name: 'Mentoring', category: 'soft', level: 4 },
    { id: 's12', name: 'Stakeholder communication', category: 'soft', level: 4 },
  ],
  projects: [
    {
      id: 'p1',
      name: 'Ledgerlite',
      description:
        'Open-source double-entry ledger library with 1.2K GitHub stars, used by four fintech startups in production. Designed the append-only schema and the reconciliation CLI.',
      tech: 'TypeScript · Postgres · Node',
      link: 'github.com/aaravmehta/ledgerlite',
    },
    {
      id: 'p2',
      name: 'Checkout latency dashboard',
      description:
        'Internal real-time dashboard tracking latency budgets per payment method; adopted by three teams and now part of the on-call rotation.',
      tech: 'React · ClickHouse',
      link: '',
    },
  ],
  certifications: [
    { id: 'c1', name: 'AWS Certified Solutions Architect – Professional', issuer: 'Amazon Web Services', date: '2023' },
    { id: 'c2', name: 'Certified Kubernetes Administrator', issuer: 'CNCF', date: '2022' },
    { id: 'c3', name: 'Best Platform Team Award', issuer: 'Northwind Commerce', date: '2023' },
  ],
};

/** Shorter content for the tiny gallery thumbnails. */
export const THUMB_CONTENT: ResumeContent = {
  ...DEMO_CONTENT,
  summary:
    'Senior software engineer with 8 years building payment platforms at scale. Led a checkout rewrite that cut p95 latency by 62%.',
  experience: DEMO_CONTENT.experience.slice(0, 1),
  projects: DEMO_CONTENT.projects.slice(0, 1),
  certifications: DEMO_CONTENT.certifications.slice(0, 2),
};

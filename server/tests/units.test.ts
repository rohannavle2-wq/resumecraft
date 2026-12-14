import { describe, expect, it } from 'vitest';
import { renderResumeBody, renderResumeHtml, resumeCss } from '../../shared/templates';
import { DEMO_CONTENT, THUMB_CONTENT } from '../../shared/demo';
import {
  TEMPLATES,
  TEMPLATE_MAP,
  computeCompletion,
  defaultTheme,
  emptyContent,
  planAllows,
  FREE_TEMPLATES,
  type ResumeContent,
} from '../../shared/types';
import { detectRole, ROLES } from '../../shared/roles';
import { encrypt, decrypt, encryptJson, decryptJson, hashPassword, verifyPassword, sha256 } from '../src/lib/crypto';
import { buildPrompt, resumeDigest, parseJsonReply } from '../src/ai/prompts';

const theme = (id: string) => ({ ...defaultTheme(), templateId: id as never });

describe('completion scoring', () => {
  it('is 0 for an empty resume and 100 for the full demo', () => {
    expect(computeCompletion(emptyContent())).toBe(0);
    expect(computeCompletion(DEMO_CONTENT)).toBe(100);
  });

  it('rewards a partial resume proportionally', () => {
    const partial: ResumeContent = {
      ...emptyContent(),
      personal: { ...emptyContent().personal, fullName: 'A', title: 'B', email: 'c@d.e' },
      summary: 'x'.repeat(60),
    };
    const score = computeCompletion(partial);
    expect(score).toBeGreaterThan(10);
    expect(score).toBeLessThan(60);
  });

  it('never exceeds 100 even with duplicated content', () => {
    const heavy: ResumeContent = {
      ...DEMO_CONTENT,
      experience: [...DEMO_CONTENT.experience, ...DEMO_CONTENT.experience],
      skills: [...DEMO_CONTENT.skills, ...DEMO_CONTENT.skills],
    };
    expect(computeCompletion(heavy)).toBe(100);
  });
});

describe('templates', () => {
  it('ships ten templates with unique ids and names', () => {
    expect(TEMPLATES).toHaveLength(10);
    expect(new Set(TEMPLATES.map((t) => t.id)).size).toBe(10);
    expect(new Set(TEMPLATES.map((t) => t.name)).size).toBe(10);
    expect(FREE_TEMPLATES.length).toBe(4);
    expect(TEMPLATES.filter((t) => t.premium).length).toBe(6);
  });

  it('renders every template without throwing and includes the person', () => {
    for (const tpl of TEMPLATES) {
      const html = renderResumeHtml(DEMO_CONTENT, theme(tpl.id), { baseUrl: '' });
      expect(html).toContain('Aarav Mehta');
      expect(html).toContain(`tpl-${tpl.id}`);
      expect(html.length).toBeGreaterThan(3000);
    }
  });

  it('produces different markup per template', () => {
    const a = renderResumeBody(DEMO_CONTENT, theme('modern'));
    const b = renderResumeBody(DEMO_CONTENT, theme('academic'));
    expect(a).not.toBe(b);
  });

  it('escapes user text so it cannot inject markup', () => {
    const hostile: ResumeContent = {
      ...DEMO_CONTENT,
      personal: { ...DEMO_CONTENT.personal, fullName: '<script>alert(1)</script>', title: 'A & B' },
      summary: '<img src=x onerror=alert(1)>',
    };
    const html = renderResumeHtml(hostile, theme('modern'), { baseUrl: '' });
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('A &amp; B');
    expect(html).not.toContain('<img src=x');
    expect(html).toContain('&lt;img');
  });

  it('omits empty sections rather than printing placeholders', () => {
    const bare: ResumeContent = { ...emptyContent(), personal: { ...emptyContent().personal, fullName: 'Only Name' } };
    const html = renderResumeHtml(bare, theme('minimalist'), { baseUrl: '' });
    expect(html).not.toContain('Work Experience');
    expect(html).not.toContain('undefined');
    expect(html).not.toContain('[object Object]');
  });

  it('honours the section order from the theme', () => {
    const ordered = { ...theme('corporate'), sectionOrder: ['skills', 'summary', 'experience', 'education', 'projects', 'certifications'] } as never;
    const html = renderResumeBody(DEMO_CONTENT, ordered);
    expect(html.indexOf('Skills')).toBeLessThan(html.indexOf('Professional Summary'));
  });

  it('applies the accent colour and font choice', () => {
    const css = resumeCss({ ...theme('modern'), accent: '#db2777', font: 'serif' }, {});
    expect(css).toContain('--accent: #db2777');
    expect(css).toContain('Source Serif 4');
  });

  it('sets an A4 page box for print', () => {
    const html = renderResumeHtml(DEMO_CONTENT, theme('modern'), { baseUrl: 'http://x', forPrint: true });
    expect(html).toContain('@page');
    expect(html).toContain('size: A4');
    expect(html).toContain('15mm 14mm');
    expect(html).toContain("@font-face{font-family:'Inter'");
  });

  it('renders a thumbnail-sized document for gallery previews', () => {
    const html = renderResumeHtml(THUMB_CONTENT, theme('student'), { baseUrl: '' });
    expect(html).toContain('Aarav Mehta');
    expect(html.length).toBeLessThan(renderResumeHtml(DEMO_CONTENT, theme('student'), { baseUrl: '' }).length);
  });
});

describe('plan rules', () => {
  it('ranks plans and gates templates by tier', () => {
    expect(planAllows('free', 'free')).toBe(true);
    expect(planAllows('free', 'pro')).toBe(false);
    expect(planAllows('pro', 'premium')).toBe(false);
    expect(planAllows('premium', 'pro')).toBe(true);
    expect(TEMPLATE_MAP.executive.premium).toBe(true);
    expect(TEMPLATE_MAP.corporate.premium).toBe(false);
  });
});

describe('role library', () => {
  it('covers the roles the templates target', () => {
    expect(ROLES.length).toBeGreaterThanOrEqual(10);
    for (const r of ROLES) {
      expect(r.summaries.length).toBeGreaterThan(0);
      expect(r.skills.technical.length).toBeGreaterThan(0);
      expect(r.bullets.length).toBeGreaterThan(0);
    }
  });

  it('detects a role from a free-text title', () => {
    expect(detectRole('Senior Software Engineer').id).toBe('software_developer');
    expect(detectRole('Business Analyst II').id).toBe('business_analyst');
    expect(detectRole('Head of Marketing').id).toBe('marketing');
    expect(detectRole('Final year student').id).toBe('fresher');
    expect(detectRole('VP Engineering').id).toBe('executive');
  });
});

describe('crypto', () => {
  it('round-trips encrypted values and hides the plaintext', async () => {
    const cipher = encrypt('+91 98200 41123');
    expect(cipher.startsWith('v1.')).toBe(true);
    expect(cipher).not.toContain('98200');
    expect(decrypt(cipher)).toBe('+91 98200 41123');

    const json = encryptJson({ a: 1, b: ['x'] });
    expect(decryptJson(json, {})).toEqual({ a: 1, b: ['x'] });
  });

  it('handles a tampered ciphertext by returning the fallback', () => {
    const cipher = encryptJson({ hello: 'world' });
    const tampered = cipher.slice(0, -4) + 'AAAA';
    expect(decryptJson(tampered, { fallback: true })).toEqual({ fallback: true });
  });

  it('hashes passwords with bcrypt and verifies them', async () => {
    const hash = await hashPassword('Passw0rd123');
    expect(hash).toMatch(/^\$2[aby]\$/);
    expect(await verifyPassword('Passw0rd123', hash)).toBe(true);
    expect(await verifyPassword('nope', hash)).toBe(false);
    expect(await verifyPassword('x', null)).toBe(false);
  });

  it('hashes tokens deterministically for lookup', () => {
    expect(sha256('abc')).toBe(sha256('abc'));
    expect(sha256('abc')).not.toBe(sha256('abd'));
  });
});

describe('AI prompt library', () => {
  it('builds a prompt per feature that names the resume facts', () => {
    const p = buildPrompt('summary', DEMO_CONTENT, {});
    expect(p.user).toContain('Northwind Commerce');
    expect(p.system).toMatch(/never invent/i);
    expect(p.json).toBe(false);
  });

  it('asks for JSON where the UI expects structure', () => {
    expect(buildPrompt('ats', DEMO_CONTENT, {}).json).toBe(true);
    expect(buildPrompt('analyze', DEMO_CONTENT, {}).json).toBe(true);
    expect(buildPrompt('skills', DEMO_CONTENT, {}).json).toBe(true);
  });

  it('summarises the resume without leaking the photo blob', () => {
    const withPhoto: ResumeContent = { ...DEMO_CONTENT, personal: { ...DEMO_CONTENT.personal, photo: 'data:image/jpeg;base64,AAAA' } };
    expect(resumeDigest(withPhoto)).not.toContain('base64');
  });

  it('parses JSON replies with or without fences', () => {
    expect(parseJsonReply('{"a":1}', {})).toEqual({ a: 1 });
    expect(parseJsonReply('```json\n{"a":2}\n```', {})).toEqual({ a: 2 });
    expect(parseJsonReply('not json at all', { ok: false })).toEqual({ ok: false });
    expect(parseJsonReply('Here you go: {"a":3} thanks', {})).toEqual({ a: 3 });
  });
});

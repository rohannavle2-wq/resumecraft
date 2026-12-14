/**
 * The resume renderer. One function produces the HTML that the browser preview
 * shows and that Chromium prints to PDF, so the two can never drift apart.
 *
 * Everything is plain string output: no React, no DOM. That keeps it usable from
 * the API process (server-side PDF) and from the editor (live preview iframe).
 */
import {
  ResumeContent,
  ResumeTheme,
  TemplateDef,
  TEMPLATE_MAP,
  SectionKey,
  SKILL_LABELS,
  SkillCategory,
} from './types';

export interface RenderOptions {
  /** Origin used for webfont URLs, e.g. "http://127.0.0.1:4000". */
  baseUrl?: string;
  /** True when rendering for PDF: forces print colours and page rules. */
  forPrint?: boolean;
}

const esc = (v: unknown): string =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const nl2br = (v: string) => esc(v).replace(/\n/g, '<br />');

const has = (v?: string | null) => Boolean(v && String(v).trim());

/* ------------------------------------------------------------------ colour */

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '').trim();
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [79, 70, 229];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mix(hex: string, withHex: string, weight: number): string {
  const a = hexToRgb(hex);
  const b = hexToRgb(withHex);
  const w = Math.max(0, Math.min(1, weight));
  const c = a.map((v, i) => Math.round(v * (1 - w) + b[i] * w));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}
const tint = (hex: string, w: number) => mix(hex, '#ffffff', w);
const shade = (hex: string, w: number) => mix(hex, '#000000', w);

function readableOn(hex: string): '#ffffff' | '#0b1220' {
  const [r, g, b] = hexToRgb(hex);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.62 ? '#0b1220' : '#ffffff';
}

/* -------------------------------------------------------------------- fonts */

const FONT_SANS = "'Inter', 'Helvetica Neue', Arial, sans-serif";
const FONT_SERIF = "'Source Serif 4', Georgia, 'Times New Roman', serif";

function fontStack(choice: ResumeTheme['font']): { body: string; head: string } {
  if (choice === 'serif') return { body: FONT_SERIF, head: FONT_SERIF };
  if (choice === 'mixed') return { body: FONT_SANS, head: FONT_SERIF };
  return { body: FONT_SANS, head: FONT_SANS };
}

function fontFaces(baseUrl: string): string {
  const b = baseUrl.replace(/\/$/, '');
  const face = (family: string, file: string, weight: number, style = 'normal') =>
    `@font-face{font-family:'${family}';src:url('${b}/fonts/${file}') format('woff2');font-weight:${weight};font-style:${style};font-display:swap;}`;
  return [
    face('Inter', 'Inter-400.woff2', 400),
    face('Inter', 'Inter-500.woff2', 500),
    face('Inter', 'Inter-600.woff2', 600),
    face('Inter', 'Inter-700.woff2', 700),
    face('Source Serif 4', 'SourceSerif4-400.woff2', 400),
    face('Source Serif 4', 'SourceSerif4-600.woff2', 600),
  ].join('\n');
}

/* --------------------------------------------------------------------- data */

const contactParts = (c: ResumeContent): string[] => {
  const p = c.personal;
  const parts: string[] = [];
  if (has(p.email)) parts.push(esc(p.email));
  if (has(p.phone)) parts.push(esc(p.phone));
  if (has(p.location)) parts.push(esc(p.location));
  if (has(p.linkedin)) parts.push(esc(p.linkedin.replace(/^https?:\/\//, '')));
  if (has(p.portfolio)) parts.push(esc(p.portfolio.replace(/^https?:\/\//, '')));
  return parts;
};

const dateRange = (start: string, end: string, current?: boolean): string => {
  const s = has(start) ? esc(start) : '';
  const e = current ? 'Present' : has(end) ? esc(end) : '';
  if (s && e) return `${s} — ${e}`;
  return s || e;
};

function initials(name: string): string {
  const bits = name.trim().split(/\s+/).filter(Boolean);
  if (!bits.length) return 'RC';
  return (bits[0][0] + (bits.length > 1 ? bits[bits.length - 1][0] : '')).toUpperCase();
}

/* ------------------------------------------------------------------ pieces */

function skillDots(level: number): string {
  if (!level) return '';
  const dots = [1, 2, 3, 4, 5]
    .map((i) => `<span class="dot${i <= level ? ' on' : ''}"></span>`)
    .join('');
  return `<span class="dots">${dots}</span>`;
}

function renderSkills(c: ResumeContent, tpl: TemplateDef): string {
  const skills = (c.skills ?? []).filter((s) => has(s.name));
  if (!skills.length) return '';
  const order: SkillCategory[] = ['technical', 'tool', 'language', 'soft'];
  const groups = order
    .map((cat) => ({ cat, items: skills.filter((s) => s.category === cat) }))
    .filter((g) => g.items.length);
  const rest = skills.filter((s) => !order.includes(s.category));
  if (rest.length) groups.push({ cat: 'technical', items: rest });

  const body = groups
    .map((g) => {
      const label = `<span class="sk-label">${esc(SKILL_LABELS[g.cat])}</span>`;
      if (tpl.skills === 'dots') {
        const rows = g.items
          .map(
            (s) =>
              `<div class="sk-row"><span class="sk-name">${esc(s.name)}</span>${skillDots(s.level)}</div>`,
          )
          .join('');
        return `<div class="sk-group">${label}<div class="sk-rows">${rows}</div></div>`;
      }
      if (tpl.skills === 'chips') {
        const chips = g.items.map((s) => `<span class="chip">${esc(s.name)}</span>`).join('');
        return `<div class="sk-group">${label}<div class="chips">${chips}</div></div>`;
      }
      if (tpl.skills === 'grid') {
        const cells = g.items.map((s) => `<span class="sk-cell">${esc(s.name)}</span>`).join('');
        return `<div class="sk-group">${label}<div class="sk-grid">${cells}</div></div>`;
      }
      const inline = g.items
        .map((s) => esc(s.name) + (s.level ? `<span class="lvl">${'•'.repeat(s.level)}</span>` : ''))
        .join('<span class="sep">, </span>');
      return `<div class="sk-group inline-group">${label}<span class="sk-inline">${inline}</span></div>`;
    })
    .join('');

  return `<section class="sec sec-skills"><h2 class="sec-title">${esc('Skills')}</h2>${body}</section>`;
}

function renderExperience(c: ResumeContent): string {
  const items = (c.experience ?? []).filter((e) => has(e.company) || has(e.role));
  if (!items.length) return '';
  const entries = items
    .map((e) => {
      const bullets = (e.bullets ?? []).filter(has);
      const achievements = (e.achievements ?? []).filter(has);
      return `<article class="entry">
  <div class="entry-top">
    <div class="entry-left">
      <div class="entry-role">${esc(e.role || '')}</div>
      <div class="entry-org">${esc(e.company || '')}${has(e.location) ? `<span class="entry-loc"> · ${esc(e.location!)}</span>` : ''}</div>
    </div>
    <div class="entry-date">${dateRange(e.start, e.end, e.current)}</div>
  </div>
  ${bullets.length ? `<ul class="bullets">${bullets.map((b) => `<li>${nl2br(b)}</li>`).join('')}</ul>` : ''}
  ${
    achievements.length
      ? `<div class="ach"><span class="ach-label">Key achievements</span><ul class="bullets">${achievements
          .map((b) => `<li>${nl2br(b)}</li>`)
          .join('')}</ul></div>`
      : ''
  }
</article>`;
    })
    .join('');
  return `<section class="sec sec-experience"><h2 class="sec-title">${esc('Work Experience')}</h2>${entries}</section>`;
}

function renderEducation(c: ResumeContent): string {
  const items = (c.education ?? []).filter((e) => has(e.institution) || has(e.degree));
  if (!items.length) return '';
  const entries = items
    .map(
      (e) => `<article class="entry entry-edu">
  <div class="entry-top">
    <div class="entry-left">
      <div class="entry-role">${esc(e.degree || '')}${has(e.field) ? `<span class="entry-field"> · ${esc(e.field)}</span>` : ''}</div>
      <div class="entry-org">${esc(e.institution || '')}</div>
    </div>
    <div class="entry-date">${esc(e.year || '')}</div>
  </div>
  ${has(e.achievements) ? `<p class="entry-note">${nl2br(e.achievements)}</p>` : ''}
</article>`,
    )
    .join('');
  return `<section class="sec sec-education"><h2 class="sec-title">${esc('Education')}</h2>${entries}</section>`;
}

function renderProjects(c: ResumeContent): string {
  const items = (c.projects ?? []).filter((p) => has(p.name));
  if (!items.length) return '';
  const entries = items
    .map(
      (p) => `<article class="entry entry-project">
  <div class="entry-top">
    <div class="entry-left">
      <div class="entry-role">${esc(p.name)}</div>
      ${has(p.tech) ? `<div class="entry-org">${esc(p.tech)}</div>` : ''}
    </div>
    ${has(p.link) ? `<div class="entry-date entry-link">${esc(p.link.replace(/^https?:\/\//, ''))}</div>` : ''}
  </div>
  ${has(p.description) ? `<p class="entry-note">${nl2br(p.description)}</p>` : ''}
</article>`,
    )
    .join('');
  return `<section class="sec sec-projects"><h2 class="sec-title">${esc('Projects')}</h2>${entries}</section>`;
}

function renderCertifications(c: ResumeContent): string {
  const items = (c.certifications ?? []).filter((x) => has(x.name));
  if (!items.length) return '';
  const entries = items
    .map(
      (x) => `<div class="cert">
  <span class="cert-name">${esc(x.name)}</span>
  ${has(x.issuer) ? `<span class="cert-issuer">${esc(x.issuer)}</span>` : ''}
  ${has(x.date) ? `<span class="cert-date">${esc(x.date)}</span>` : ''}
</div>`,
    )
    .join('');
  return `<section class="sec sec-certs"><h2 class="sec-title">${esc('Certifications & Achievements')}</h2><div class="certs">${entries}</div></section>`;
}

function renderSummary(c: ResumeContent): string {
  if (!has(c.summary)) return '';
  return `<section class="sec sec-summary"><h2 class="sec-title">${esc('Professional Summary')}</h2><p class="summary">${nl2br(c.summary)}</p></section>`;
}

/* ------------------------------------------------------------------ header */

function contactLine(c: ResumeContent, sep: string, cls = 'contact'): string {
  const parts = contactParts(c);
  if (!parts.length) return '';
  return `<div class="${cls}">${parts.join(sep)}</div>`;
}

function renderHeader(c: ResumeContent, theme: ResumeTheme, tpl: TemplateDef): string {
  const p = c.personal;
  const name = has(p.fullName) ? esc(p.fullName) : 'Your Name';
  const title = has(p.title) ? esc(p.title) : '';
  const photo =
    theme.showPhoto && has(p.photo)
      ? `<img class="ph" src="${esc(p.photo)}" alt="" />`
      : '';

  const base = `<div class="hdr-name">${name}</div>${title ? `<div class="hdr-title">${title}</div>` : ''}`;
  const dupe = `<div class="hdr-name">${name}</div>`;

  switch (tpl.header) {
    case 'band':
      return `<header class="hdr hdr-band">
  <div class="hdr-band-inner">
    <div class="hdr-main">${base}</div>
    ${contactLine(c, '<span class="dotsep">•</span>', 'contact contact-onband')}
  </div>
  ${photo}
</header>`;
    case 'split':
      return `<header class="hdr hdr-split">
  <div class="hdr-main">${base}</div>
  <div class="hdr-side">${contactLine(c, '', 'contact contact-stack')}</div>
  ${photo}
</header>`;
    case 'centered':
      return `<header class="hdr hdr-centered">
  ${photo}
  <div class="hdr-main">${dupe}${title ? `<div class="hdr-title">${title}</div>` : ''}</div>
  ${contactLine(c, '<span class="dotsep">•</span>')}
</header>`;
    case 'spine':
      return `<header class="hdr hdr-spine">
  <div class="hdr-spine-bar"></div>
  <div class="hdr-main">${base}${contactLine(c, '<span class="dotsep">•</span>')}</div>
  ${photo}
</header>`;
    case 'exec':
      return `<header class="hdr hdr-exec">
  <div class="hdr-exec-top">${dupe}${photo}</div>
  ${title ? `<div class="hdr-title">${title}</div>` : ''}
  ${contactLine(c, '<span class="dotsep">|</span>')}
</header>`;
    case 'monogram':
      return `<header class="hdr hdr-mono">
  <div class="monogram">${theme.showPhoto && has(p.photo) ? `<img class="ph ph-mono" src="${esc(p.photo)}" alt="" />` : esc(initials(p.fullName || 'RC'))}</div>
  <div class="hdr-main">${base}${contactLine(c, '<span class="dotsep">•</span>')}</div>
</header>`;
    case 'block':
    default:
      return `<header class="hdr hdr-block">
  <div class="hdr-block-inner">
    <div class="hdr-main">${base}${contactLine(c, '<span class="dotsep">•</span>')}</div>
    ${photo}
  </div>
</header>`;
  }
}

/* -------------------------------------------------------------------- body */

export function renderSections(content: ResumeContent, theme: ResumeTheme, tpl: TemplateDef, keys?: SectionKey[]): string {
  const map: Record<SectionKey, () => string> = {
    summary: () => renderSummary(content),
    experience: () => renderExperience(content),
    education: () => renderEducation(content),
    skills: () => renderSkills(content, tpl),
    projects: () => renderProjects(content),
    certifications: () => renderCertifications(content),
  };
  const order = keys ?? theme.sectionOrder ?? (Object.keys(map) as SectionKey[]);
  return order.map((k) => map[k]()).filter(Boolean).join('\n');
}

function asideKeys(tpl: TemplateDef): SectionKey[] {
  if (tpl.aside === 'contact-skills') return ['skills', 'certifications'];
  if (tpl.aside === 'skills') return ['skills'];
  return [];
}

export function renderResumeBody(content: ResumeContent, theme: ResumeTheme): string {
  const tpl = TEMPLATE_MAP[theme.templateId] ?? TEMPLATE_MAP.modern;
  const header = renderHeader(content, theme, tpl);
  if (tpl.layout === 'card') {
    const asideK = asideKeys(tpl);
    const mainKeys = (theme.sectionOrder ?? []).filter((k) => !asideK.includes(k));
    const asideHtml = renderSections(content, theme, tpl, asideK);
    return `<div class="doc">
  ${header}
  ${asideHtml ? `<aside class="card">${asideHtml}</aside>` : ''}
  <main class="main">${renderSections(content, theme, tpl, mainKeys)}</main>
</div>`;
  }
  return `<div class="doc">${header}<main class="main">${renderSections(content, theme, tpl)}</main></div>`;
}

/* --------------------------------------------------------------------- css */

function headerCss(accent: string): string {
  const on = readableOn(accent);
  return `
/* ---- header variants ---- */
.hdr { margin-bottom: 18px; position: relative; }
.hdr-main { min-width: 0; }
.hdr-name { font-family: var(--font-head); font-size: 30px; line-height: 1.08; font-weight: 700; letter-spacing: -0.02em; color: var(--ink); }
.hdr-title { font-size: 11.5px; letter-spacing: 0.14em; text-transform: uppercase; font-weight: 600; color: var(--accent); margin-top: 5px; }
.contact { font-size: 9.9px; color: var(--muted); line-height: 1.55; }
.contact .c-sep { color: var(--line); margin: 0 6px; }
.contact .dotsep { color: var(--accent); opacity: .7; margin: 0 6px; }
.contact-stack { display: flex; flex-direction: column; text-align: right; gap: 1px; }

.hdr-band { margin: 0 0 18px; padding: 24px 26px 22px; background: ${accent}; color: ${on}; border-radius: 10px; }
.hdr-band .hdr-name { color: ${on}; }
.hdr-band .hdr-title { color: ${tint(accent, 0.55)}; }
.hdr-band .contact-onband { color: ${tint(accent, 0.78)}; margin-top: 10px; }
.hdr-band .contact-onband .dotsep { color: ${tint(accent, 0.45)}; }
.hdr-band-inner { display: flex; flex-direction: column; }

.hdr-split { display: flex; justify-content: space-between; align-items: flex-start; gap: 20px; padding-bottom: 14px; border-bottom: 2px solid var(--accent); }
.hdr-split .hdr-name { font-size: 30px; }
.hdr-split .hdr-main { flex: 1 1 auto; }
.hdr-split .hdr-title { letter-spacing: .1em; }
.hdr-split .hdr-side { flex: 0 1 auto; max-width: 46%; }

.hdr-centered { text-align: center; padding-bottom: 12px; border-bottom: 1px solid var(--line); position: relative; }
.hdr-centered::after { content: ""; position: absolute; left: 50%; transform: translateX(-50%); bottom: -3px; width: 72px; height: 3px; background: var(--accent); }
.hdr-centered .hdr-name { font-size: 31px; letter-spacing: 0.01em; }
.hdr-centered .hdr-title { letter-spacing: 0.22em; }
.hdr-centered .contact { margin-top: 8px; }

.hdr-spine { display: flex; align-items: center; gap: 16px; padding-bottom: 16px; border-bottom: 1px solid var(--line); }
.hdr-spine-bar { width: 6px; align-self: stretch; background: var(--accent); border-radius: 3px; flex: 0 0 6px; }
.hdr-spine .contact { margin-top: 7px; }

.hdr-exec { border-top: 1.5px solid var(--ink); border-bottom: 1.5px solid var(--ink); padding: 14px 0 12px; }
.hdr-exec-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 18px; }
.hdr-exec .hdr-name { text-transform: uppercase; letter-spacing: 0.16em; font-size: 24px; font-weight: 600; }
.hdr-exec .hdr-title { letter-spacing: 0.2em; margin-top: 6px; }
.hdr-exec .contact { margin-top: 8px; }

.hdr-mono { display: flex; align-items: center; gap: 16px; padding-bottom: 16px; border-bottom: 1px solid var(--line); }
.monogram { width: 58px; height: 58px; border-radius: 16px; background: ${accent}; color: ${on}; display: flex; align-items: center; justify-content: center; font-family: var(--font-head); font-size: 21px; font-weight: 700; letter-spacing: 0.02em; flex: 0 0 58px; overflow: hidden; }
.ph { width: 62px; height: 62px; border-radius: 8px; object-fit: cover; flex: 0 0 auto; }
.ph-mono { width: 100%; height: 100%; border-radius: 0; }
.hdr-mono .contact { margin-top: 7px; }

.hdr-block { margin: 0 0 18px; padding: 22px 24px 20px; background: ${tint(accent, 0.9)}; border-left: 4px solid ${accent}; border-radius: 6px; }
.hdr-block-inner { display: flex; align-items: center; gap: 18px; justify-content: space-between; }
.hdr-block .hdr-name { font-size: 29px; }
.hdr-block .contact { margin-top: 8px; }
`;
}

export function resumeCss(theme: ResumeTheme, opts: RenderOptions = {}): string {
  const tpl = TEMPLATE_MAP[theme.templateId] ?? TEMPLATE_MAP.modern;
  const accent = /^#[0-9a-f]{3,8}$/i.test(theme.accent) ? theme.accent : tpl.accent;
  const fonts = fontStack(theme.font);
  const density = theme.density ?? tpl.density;
  const gap = density === 'compact' ? 12 : density === 'relaxed' ? 22 : 17;
  const scale = (theme.fontScale || 1) * (density === 'compact' ? 0.97 : density === 'relaxed' ? 1.02 : 1);
  const base = (10.6 * scale).toFixed(2);
  const lineH = density === 'compact' ? 1.42 : density === 'relaxed' ? 1.62 : 1.5;
  const secGap = density === 'compact' ? 13 : density === 'relaxed' ? 20 : 16;
  const padV = density === 'compact' ? 40 : 46;
  const padH = density === 'compact' ? 46 : 52;
  const heading = tpl.heading;

  const headingCss: Record<string, string> = {
    rule: `.sec-title { font-size: ${(10.4 * scale).toFixed(2)}px; letter-spacing: .13em; text-transform: uppercase; color: var(--accent); padding-bottom: 5px; border-bottom: 1px solid var(--accent-soft-2); }`,
    bar: `.sec-title { font-size: ${(11 * scale).toFixed(2)}px; letter-spacing: .02em; color: var(--ink); padding-left: 10px; border-left: 3px solid var(--accent); line-height: 1.1; }`,
    caps: `.sec-title { font-size: ${(9.6 * scale).toFixed(2)}px; letter-spacing: .22em; text-transform: uppercase; color: var(--muted); font-weight: 600; padding-bottom: 6px; border-bottom: 1px solid var(--line); }`,
    numbered: `.sec-title { font-size: ${(11.4 * scale).toFixed(2)}px; letter-spacing: .04em; color: var(--accent); font-family: var(--font-head); font-weight: 600; } .sec { counter-increment: sec; } .sec-title::before { content: counter(sec, decimal-leading-zero) "  "; color: var(--muted); font-weight: 400; }`,
    pill: `.sec-title { font-size: ${(10 * scale).toFixed(2)}px; letter-spacing: .1em; text-transform: uppercase; color: var(--accent-on-soft); background: var(--accent-soft); display: inline-block; padding: 4px 10px; border-radius: 999px; }`,
  };

  return `
${opts.baseUrl !== undefined ? fontFaces(opts.baseUrl) : ''}
:root {
  --accent: ${accent};
  --accent-soft: ${tint(accent, 0.88)};
  --accent-soft-2: ${tint(accent, 0.72)};
  --accent-on-soft: ${shade(accent, 0.25)};
  --ink: #101828;
  --muted: #5b6577;
  --line: #dfe3ea;
  --paper: #ffffff;
  --font-body: ${fonts.body};
  --font-head: ${fonts.head};
}
${headerCss(accent)}
* { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
html, body { margin: 0; padding: 0; background: var(--paper); }
body { font-family: var(--font-body); color: var(--ink); font-size: ${base}px; line-height: ${lineH}; -webkit-font-smoothing: antialiased; font-variant-ligatures: common-ligatures; }
p { margin: 0; }
a { color: inherit; text-decoration: none; }
ul { margin: 0; padding: 0; list-style: none; }
.doc { padding: 56.7px 52.9px; counter-reset: sec; }
.main { min-width: 0; }
section.sec { margin-top: ${secGap}px; }
section.sec:first-child { margin-top: 0; }
${headingCss[heading]}

.sec-title { margin: 0 0 8px; font-family: var(--font-head); font-weight: 700; break-after: avoid; }
.summary { color: #303a4b; }

.entry { margin-top: ${gap - 4}px; break-inside: avoid; }
.entry:first-of-type { margin-top: 6px; }
.entry-top { display: flex; justify-content: space-between; align-items: baseline; gap: 14px; }
.entry-left { min-width: 0; }
.entry-role { font-weight: 700; font-size: ${(11.4 * scale).toFixed(2)}px; letter-spacing: -0.005em; }
.entry-org { color: var(--accent-on-soft); font-weight: 500; font-size: ${(10.2 * scale).toFixed(2)}px; margin-top: 1px; }
.entry-field { font-weight: 400; color: var(--muted); }
.entry-loc { color: var(--muted); font-weight: 400; }
.entry-date { color: var(--muted); font-size: ${(9.4 * scale).toFixed(2)}px; white-space: nowrap; letter-spacing: .02em; font-variant-numeric: tabular-nums; }
.entry-link { color: var(--accent); }
.entry-note { margin-top: 4px; color: #3a4454; }
.bullets { margin-top: 5px; }
.bullets li { position: relative; padding-left: 13px; margin-top: 3px; color: #2b3442; }
.bullets li::before { content: ""; position: absolute; left: 2px; top: .62em; width: 4px; height: 4px; border-radius: 50%; background: var(--accent-soft-2); }
.bullets li:first-child { margin-top: 0; }
.ach { margin-top: 7px; }
.ach-label { display: block; font-size: ${(9 * scale).toFixed(2)}px; letter-spacing: .14em; text-transform: uppercase; color: var(--muted); font-weight: 600; margin-bottom: 3px; }

.sk-group { margin-top: 7px; break-inside: avoid; }
.sk-group:first-of-type { margin-top: 0; }
.sk-label { display: block; font-size: ${(8.6 * scale).toFixed(2)}px; letter-spacing: .14em; text-transform: uppercase; color: var(--muted); font-weight: 600; margin-bottom: 4px; }
.sk-rows { display: flex; flex-direction: column; gap: 3px; }
.sk-row { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.sk-name { font-size: ${(9.9 * scale).toFixed(2)}px; }
.dots { display: inline-flex; gap: 3px; flex: 0 0 auto; }
.dot { width: 5px; height: 5px; border-radius: 50%; background: var(--accent-soft-2); opacity: .45; }
.dot.on { background: var(--accent); opacity: 1; }
.chips { display: flex; flex-wrap: wrap; gap: 4px 5px; }
.chip { font-size: ${(9.2 * scale).toFixed(2)}px; padding: 2.5px 8px; border-radius: 999px; background: var(--accent-soft); color: var(--accent-on-soft); font-weight: 500; white-space: nowrap; }
.sk-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 2px 14px; }
.sk-cell { font-size: ${(9.9 * scale).toFixed(2)}px; position: relative; padding-left: 10px; }
.sk-cell::before { content: ""; position: absolute; left: 0; top: .62em; width: 3px; height: 3px; border-radius: 50%; background: var(--accent); }
.sk-inline { font-size: ${(9.9 * scale).toFixed(2)}px; }
.inline-group .sk-label { display: inline; margin-right: 7px; }
.lvl { color: var(--accent); letter-spacing: -1px; margin-left: 2px; font-size: 8px; vertical-align: super; }
.sep { color: var(--muted); }

.certs { display: flex; flex-direction: column; gap: 4px; }
.cert { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px; break-inside: avoid; }
.cert-name { font-weight: 600; font-size: ${(9.9 * scale).toFixed(2)}px; }
.cert-issuer { color: var(--muted); font-size: ${(9.4 * scale).toFixed(2)}px; }
.cert-date { margin-left: auto; color: var(--muted); font-size: ${(9.2 * scale).toFixed(2)}px; }

/* ---- skills card (two templates use this) ---- */
.card { background: ${tint(accent, 0.955)}; border: 1px solid ${tint(accent, 0.86)}; border-radius: 10px; padding: 14px 18px 16px; margin: 0 0 18px; break-inside: avoid; }
.card .sec { margin-top: 0; }
.card .sec + .sec { margin-top: 12px; }
.card .sec-title { font-size: ${(9.4 * scale).toFixed(2)}px; letter-spacing: .16em; text-transform: uppercase; color: ${shade(accent, 0.25)}; border: 0; padding: 0; margin-bottom: 7px; }
.card .sk-group + .sk-group { margin-top: 9px; }
.card .sk-rows { display: grid; grid-template-columns: 1fr 1fr; gap: 3px 24px; }
.card .skills-cols { display: grid; grid-template-columns: 1fr 1fr; gap: 0 22px; }
/* ---- print ---- */
@media print {
  html, body { background: #fff; width: auto; }
  .doc { padding: 0; min-height: 0; }
  .entry, .sec-title, .card, .sk-group, .cert { break-inside: avoid; }
  .sec-title { break-after: avoid; }
}
`;
}

export function renderResumeHtml(
  content: ResumeContent,
  theme: ResumeTheme,
  opts: RenderOptions = {},
): string {
  const title = content.personal.fullName
    ? `${content.personal.fullName} — ${content.personal.title || 'Resume'}`
    : 'Resume';
  const printCss = opts.forPrint
    ? `@page { size: A4; margin: 15mm 14mm; } html, body { width: auto; } .doc { padding: 0; }`
    : `html, body { width: 210mm; } .doc { min-height: 297mm; }`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=794" />
<title>${esc(title)}</title>
<style>
${resumeCss(theme, opts)}
${printCss}
</style>
</head>
<body class="tpl-${esc(theme.templateId)}">
${renderResumeBody(content, theme)}
</body>
</html>`;
}

/** A4 at 96dpi: 794 × 1123 px. The preview and the PDF both use this. */
export const A4 = { width: 794, height: 1123 } as const;

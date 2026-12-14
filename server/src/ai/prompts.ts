/**
 * Prompt library. Every prompt has a fixed shape so the UI can rely on the
 * output, and so nothing here invents facts about the candidate: the model is
 * told to work only from the supplied resume content.
 */
import { ResumeContent, SkillCategory } from '../../../shared/types';
import { detectRole } from '../../../shared/roles';

const HOUSE_RULES = `You are a senior resume editor and ATS specialist working inside ResumeCraft, a resume builder.
Rules you never break:
- Work only from the facts supplied. Never invent employers, dates, degrees, metrics, tools or achievements.
- If a number or detail is missing, write the bullet without it rather than making one up.
- Use plain, specific language. No buzzword soup ("synergy", "dynamic professional", "results-driven guru").
- Bullets follow: strong past-tense action verb + what was done + how + measurable result when one exists.
- British or American spelling must follow the user's existing text; default to the spelling already present.
- Return only what was asked. No preamble, no explanation, no markdown fences unless asked.`;

const SPELLING = (text: string) => {
  const t = text.toLowerCase();
  const british = /\b(organisation|organised|programme|analyse|behaviour|centre|licence|optimisation)\b/.test(t);
  return british ? 'Use British spelling, matching the resume text.' : 'Use the spelling already used in the resume text.';
};

export function resumeDigest(content: ResumeContent): string {
  const p = content.personal;
  const lines: string[] = [];
  lines.push(`Name: ${p.fullName || '(not set)'}`);
  lines.push(`Target title: ${p.title || '(not set)'}`);
  if (p.location) lines.push(`Location: ${p.location}`);

  if (content.experience.length) {
    lines.push('Experience:');
    for (const e of content.experience) {
      const dates = [e.start, e.current ? 'Present' : e.end].filter(Boolean).join(' – ');
      lines.push(`- ${e.role || 'Role'} at ${e.company || 'Company'}${dates ? ` (${dates})` : ''}`);
      for (const b of [...e.bullets, ...e.achievements]) if (b.trim()) lines.push(`  • ${b}`);
    }
  }
  if (content.education.length) {
    lines.push('Education:');
    for (const e of content.education) {
      lines.push(`- ${[e.degree, e.field].filter(Boolean).join(', ')} — ${e.institution}${e.year ? ` (${e.year})` : ''}${e.achievements ? `; ${e.achievements}` : ''}`);
    }
  }
  if (content.skills.length) {
    lines.push(`Skills: ${content.skills.map((s) => s.name).filter(Boolean).join(', ')}`);
  }
  if (content.projects.length) {
    lines.push('Projects:');
    for (const pr of content.projects) {
      lines.push(`- ${pr.name}${pr.tech ? ` (${pr.tech})` : ''}${pr.description ? `: ${pr.description}` : ''}`);
    }
  }
  if (content.certifications.length) {
    lines.push(`Certifications: ${content.certifications.map((c) => c.name).filter(Boolean).join(', ')}`);
  }
  return lines.join('\n');
}

export interface BuiltPrompt {
  system: string;
  user: string;
  json: boolean;
  maxTokens: number;
}

export function buildPrompt(
  feature: string,
  content: ResumeContent,
  extra: { text?: string; jobDescription?: string; context?: string },
): BuiltPrompt {
  const role = detectRole(content.personal.title || '');
  const digest = resumeDigest(content);
  const spelling = SPELLING(digest);

  switch (feature) {
    case 'summary':
      return {
        system: `${HOUSE_RULES}\n${spelling}\nYou write professional summaries for resumes: 2–4 sentences, 45–80 words, first person implied (no "I"), leading with the role and years of experience, then one proof point with a number where the resume has one, then what the candidate is looking for.`,
        user: `Write a professional summary for this candidate. Role context: ${role.label}.\n\nRESUME FACTS:\n${digest}\n\nReturn ONLY the summary text.`,
        json: false,
        maxTokens: 400,
      };

    case 'bullets':
      return {
        system: `${HOUSE_RULES}\n${spelling}\nYou rewrite resume bullets. Keep every fact that is already there; improve the verb, structure and clarity, and keep numbers exactly as given. Maximum 22 words per bullet.`,
        user: `Rewrite the bullet(s) below so each starts with a strong action verb and shows the outcome. Do not add facts.\n\nCONTEXT: ${role.label}\n\nBULLETS TO IMPROVE:\n${extra.text ?? ''}\n\nReturn ONLY the rewritten bullets, one per line, no numbering.`,
        json: false,
        maxTokens: 600,
      };

    case 'grammar':
      return {
        system: `${HOUSE_RULES}\n${spelling}\nYou are a careful copy-editor. Fix grammar, spelling, punctuation and inconsistent capitalisation. Do not rephrase for style, do not shorten, do not add content.`,
        user: `Correct the text below. Keep meaning and length close to the original.\n\nTEXT:\n${extra.text ?? ''}\n\nReturn the corrected text only.`,
        json: false,
        maxTokens: 900,
      };

    case 'skills':
      return {
        system: `${HOUSE_RULES}\nYou suggest skills that are genuinely implied by the candidate's own experience. Never suggest a skill the resume does not support. Return JSON only.`,
        user: `Suggest 8–12 skills for this candidate that are supported by the resume.\n\nRESUME:\n${digest}\n\nReturn JSON exactly like: {"skills":[{"name":"TypeScript","category":"technical","reason":"used in the checkout rewrite"}]} where category is one of technical, tool, soft, language.`,
        json: true,
        maxTokens: 700,
      };

    case 'ats':
      return {
        system: `${HOUSE_RULES}\nYou are an ATS reviewer. Judge only what is in the text: keyword alignment with the target role, section headings, date consistency, bullet structure, contact completeness, length, and anything that a parser would mangle. Be specific and blunt.`,
        user: `Review this resume for ATS compatibility for a ${role.label} role.\n\nRESUME:\n${digest}\n\nReturn JSON: {"score":0-100,"issues":[{"severity":"high|medium|low","message":"what is wrong","fix":"the exact change to make"}],"keywordsPresent":["..."],"keywordsMissing":["..."]}`,
        json: true,
        maxTokens: 900,
      };

    case 'analyze':
      return {
        system: `${HOUSE_RULES}\nYou are a hiring manager reading this resume for the first time. Score honestly, out of 100 per dimension, and give improvements that are specific to this text.`,
        user: `Analyse this resume for a ${role.label} role.\n\nRESUME:\n${digest}\n\nReturn JSON: {"overall":0-100,"scores":{"impact":0-100,"clarity":0-100,"structure":0-100,"keywords":0-100,"credibility":0-100},"strengths":["..."],"improvements":[{"priority":"high|medium|low","suggestion":"...","where":"section name"}],"missingSections":["..."]}`,
        json: true,
        maxTokens: 1000,
      };

    case 'tailor':
      return {
        system: `${HOUSE_RULES}\nYou tailor an existing resume to a job description without inventing experience. If the candidate lacks something the job asks for, say so in "gaps" instead of adding it.`,
        user: `Tailor this resume to the job description.\n\nJOB DESCRIPTION:\n${extra.jobDescription ?? ''}\n\nRESUME:\n${digest}\n\nReturn JSON: {"summary":"rewritten 2–4 sentence summary targeting this job","keywords":{"matched":["..."],"missing":["..."]},"bulletSuggestions":[{"original":"existing bullet","improved":"rewritten to surface the relevant outcome"}],"gaps":["honest gaps between the resume and the job"],"coverLetterHooks":["2-3 specific things to lead a cover letter with"]}`,
        json: true,
        maxTokens: 1200,
      };

    case 'cover-letter':
      return {
        system: `${HOUSE_RULES}\nYou write short, specific cover letters: 180–260 words, four or five paragraphs, no clichés, no "I am writing to apply", addressed to the hiring team, referencing the role and two concrete things from the resume.`,
        user: `Write a cover letter.\n\nJOB DESCRIPTION (may be empty):\n${extra.jobDescription ?? '(not provided)'}\n\nRESUME:\n${digest}\n\nReturn ONLY the letter text.`,
        json: false,
        maxTokens: 900,
      };

    default:
      return {
        system: HOUSE_RULES,
        user: extra.text ?? digest,
        json: false,
        maxTokens: 600,
      };
  }
}

/** Parses a JSON reply defensively; providers sometimes wrap it in fences. */
export function parseJsonReply<T>(text: string, fallback: T): T {
  const cleaned = text
    .replace(/^\s*```(?:json)?/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1)) as T;
      } catch {
        return fallback;
      }
    }
    return fallback;
  }
}

export const SKILL_CATEGORIES: SkillCategory[] = ['technical', 'tool', 'soft', 'language'];

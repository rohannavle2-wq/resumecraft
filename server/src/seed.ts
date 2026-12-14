/**
 * Seeds a demo account and a couple of example resumes.
 * Run with: npm run db:seed  (in server/)
 */
import { prisma } from './db';
import { encryptJson, hashPassword } from './lib/crypto';
import { computeCompletion, defaultTheme, emptyContent, ResumeContent, DEFAULT_ORDER } from '../../shared/types';
import { DEMO_CONTENT } from '../../shared/demo';

async function seed() {
  const email = 'demo@resumecraft.app';
  const password = 'ResumeDemo2026';

  const existing = await prisma.user.findUnique({ where: { email } });
  const user =
    existing ??
    (await prisma.user.create({
      data: {
        email,
        name: 'Aarav Mehta',
        passwordHash: await hashPassword(password),
        plan: 'premium',
        headline: 'Senior Software Engineer',
        location: 'Bengaluru, India',
        website: 'aaravmehta.dev',
        linkedin: 'linkedin.com/in/aaravmehta',
      },
    }));

  const count = await prisma.resume.count({ where: { userId: user.id } });
  if (count > 0) {
    console.log(`Seed skipped: ${email} already has ${count} resume(s).`);
    await prisma.$disconnect();
    return;
  }

  const resume = (over: Partial<ResumeContent>): ResumeContent => ({ ...DEMO_CONTENT, ...over });
  const theme = (templateId: string, accent: string, font: 'sans' | 'serif' | 'mixed' = 'sans') => ({
    ...defaultTheme(),
    templateId: templateId as never,
    accent,
    font,
    sectionOrder: [...DEFAULT_ORDER],
  });

  await prisma.resume.createMany({
    data: [
      {
        userId: user.id,
        title: 'Senior Software Engineer — 2026',
        templateId: 'modern',
        contentEnc: encryptJson(resume({})),
        themeEnc: encryptJson(theme('modern', '#4f46e5')),
        completion: computeCompletion(resume({})),
        exports: 3,
      },
      {
        userId: user.id,
        title: 'Backend engineer — Stripe application',
        templateId: 'developer',
        contentEnc: encryptJson(
          resume({
            personal: {
              ...DEMO_CONTENT.personal,
              title: 'Backend Engineer',
              fullName: 'Aarav Mehta',
            },
            summary:
              'Backend engineer with 8 years building payment systems that cannot afford downtime. Rewrote a checkout service handling ₹420 crore a month; p95 latency down 62%, failure rate down a third.',
          }),
        ),
        themeEnc: encryptJson(theme('developer', '#2563eb')),
        completion: 92,
        exports: 1,
      },
      {
        userId: user.id,
        title: 'Executive summary — leadership role',
        templateId: 'executive',
        contentEnc: encryptJson(
          resume({
            personal: { ...DEMO_CONTENT.personal, title: 'Engineering Manager' },
            summary: '',
          }),
        ),
        themeEnc: encryptJson(theme('executive', '#111827', 'serif')),
        completion: 64,
      },
    ],
  });

  const freeEmail = 'free@resumecraft.app';
  if (!(await prisma.user.findUnique({ where: { email: freeEmail } }))) {
    const free = await prisma.user.create({
      data: { email: freeEmail, name: 'Free Plan Demo', passwordHash: await hashPassword('ResumeDemo2026') },
    });
    await prisma.resume.create({
      data: {
        userId: free.id,
        title: 'My free resume',
        templateId: 'minimalist',
        contentEnc: encryptJson(emptyContent()),
        themeEnc: encryptJson(theme('minimalist', '#0f172a')),
        completion: 0,
      },
    });
  }

  console.log(`Seeded demo account ${email} / ${password}`);
  await prisma.$disconnect();
}

seed().catch(async (err) => {
  console.error(err);
  await prisma.$disconnect();
  process.exit(1);
});

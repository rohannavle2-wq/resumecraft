import { expect, test } from '@playwright/test';
import { previewText, register, uniqueEmail, PASSWORD } from './helpers';

test.describe('core journey', () => {
  test('register → wizard → autosave → reload → PDF download', async ({ page }) => {
    const email = uniqueEmail('journey');
    await register(page, email, 'Journey Tester');

    await expect(page.getByRole('heading', { name: 'My resumes' })).toBeVisible();
    // A starter resume is created at registration.
    await expect(page.getByText('My first resume')).toBeVisible();

    await page.getByRole('link', { name: /Edit resume|Edit$/ }).first().click();
    await page.waitForURL(/\/resume\/.+\/edit/);

    // Step 1 — personal details
    await page.getByPlaceholder('Aarav Mehta').fill('Journey Tester');
    await page.getByPlaceholder('Senior Software Engineer').fill('QA Automation Lead');
    await page.getByPlaceholder('you@example.com').fill(email);
    await page.getByPlaceholder('+91 98200 41123').fill('+1 555 010 9999');
    await page.getByPlaceholder('Bengaluru, India').fill('Austin, TX');

    // The live preview must reflect the typing.
    await expect.poll(async () => previewText(page), { timeout: 15_000 }).toContain('Journey Tester');

    // Step 2 — summary
    await page.getByRole('button', { name: 'Step 2: Summary' }).click();
    const summary = page.locator('textarea').first();
    await summary.fill('Automation lead with nine years testing payment systems, cutting release regressions by 40 percent.');
    await expect.poll(async () => previewText(page), { timeout: 15_000 }).toContain('Automation lead with nine years');

    // Step 3 — experience
    await page.getByRole('button', { name: 'Step 3: Experience' }).click();
    await page.getByRole('button', { name: 'Add work experience' }).click();
    await page.getByPlaceholder('Senior Software Engineer').last().fill('Test Engineering Manager');
    await page.getByPlaceholder('Northwind Commerce').last().fill('Northwind Commerce');
    await page.getByPlaceholder(/Led a four-engineer team/).last().fill('Built a Playwright suite of 120 tests, cutting production regressions by 40%.');

    // Wait for the autosave indicator to settle on saved.
    await expect(page.getByText(/All changes saved|Saved \d/)).toBeVisible({ timeout: 20_000 });

    // Reload: everything must come back from the server.
    await page.reload();
    await expect(page.getByPlaceholder('Aarav Mehta')).toHaveValue('Journey Tester', { timeout: 20_000 });
    await expect.poll(async () => previewText(page), { timeout: 20_000 }).toContain('Test Engineering Manager');

    // PDF export via the real server renderer.
    const [download] = await Promise.all([
      page.waitForEvent('download', { timeout: 60_000 }),
      page.getByRole('button', { name: /^PDF$/ }).click(),
    ]);
    const path = await download.path();
    expect(path).toBeTruthy();
    const fs = await import('node:fs/promises');
    const head = (await fs.readFile(path!, 'utf8')).slice(0, 5);
    expect(head).toBe('%PDF-');
    const stat = await fs.stat(path!);
    expect(stat.size).toBeGreaterThan(15_000);
  });

  test('data survives logout and login', async ({ page }) => {
    const email = uniqueEmail('persist');
    await register(page, email, 'Persist Tester');
    await page.getByRole('link', { name: /Edit resume|Edit$/ }).first().click();
    await page.waitForURL(/\/resume\/.+\/edit/);
    await page.getByPlaceholder('Aarav Mehta').fill('Persist Tester');
    await expect(page.getByText(/All changes saved|Saved \d/)).toBeVisible({ timeout: 20_000 });

    await page.getByRole('link', { name: 'Dashboard' }).click();
    await page.getByRole('button', { name: 'Account menu' }).click();
    await page.getByRole('menuitem', { name: 'Sign out' }).click();
    await page.waitForURL('/');

    await page.goto('/login');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password', { exact: false }).fill(PASSWORD);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await page.waitForURL(/\/dashboard/);
    await page.getByRole('link', { name: /Edit resume|Edit$/ }).first().click();
    await expect(page.getByPlaceholder('Aarav Mehta')).toHaveValue('Persist Tester');
  });

  test('free plan locks Pro templates and the upgrade path is real', async ({ page }) => {
    const email = uniqueEmail('gating');
    await register(page, email, 'Gate Tester');
    await page.getByRole('link', { name: /Edit resume|Edit$/ }).first().click();
    await page.waitForURL(/\/resume\/.+\/edit/);
    await page.getByRole('button', { name: 'Step 8: Design' }).click();
    // The Pro badge marks locked templates.
    await page.getByRole('button', { name: /Executive/ }).click();
    await page.waitForURL(/\/billing\?plan=pro/);
    await expect(page.getByRole('heading', { name: 'Plan & billing' })).toBeVisible();
    await expect(page.getByText('Payments are not connected on this deployment')).toBeVisible();
  });

  test('AI surfaces a real not-configured state', async ({ page }) => {
    const email = uniqueEmail('ai');
    await register(page, email, 'AI Tester');
    await page.getByRole('link', { name: /Edit resume|Edit$/ }).first().click();
    await page.waitForURL(/\/resume\/.+\/edit/);
    await page.getByRole('button', { name: 'Step 2: Summary' }).click();
    await expect(page.getByText(/AI is not configured on this deployment/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Generate with AI' })).toBeDisabled();
  });

  test('password reset link works end to end without SMTP', async ({ page }) => {
    const email = uniqueEmail('reset');
    await register(page, email, 'Reset Tester');
    await page.getByRole('link', { name: 'Dashboard' }).click();
    await page.getByRole('button', { name: 'Account menu' }).click();
    await page.getByRole('menuitem', { name: 'Sign out' }).click();

    await page.goto('/forgot-password');
    await page.getByLabel('Email').fill(email);
    await page.getByRole('button', { name: 'Send reset link' }).click();
    const link = page.locator('a[href*="/reset-password?token="]').first();
    await expect(link).toBeVisible();
    const href = await link.getAttribute('href');
    await page.goto(href!);
    await page.getByLabel('New password', { exact: true }).fill('BrandNewPass1');
    await page.getByLabel('Confirm password').fill('BrandNewPass1');
    await page.getByRole('button', { name: 'Set new password' }).click();
    await page.waitForURL(/\/dashboard/);
  });
});

test.describe('responsive', () => {
  for (const size of [
    { width: 390, height: 844, label: 'mobile' },
    { width: 768, height: 1024, label: 'tablet' },
    { width: 1280, height: 900, label: 'desktop' },
  ]) {
    test(`landing and dashboard fit ${size.label} (${size.width}px)`, async ({ page }) => {
      await page.setViewportSize({ width: size.width, height: size.height });
      await page.goto('/');
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(1);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Create My Resume' }).first()).toBeVisible();

      const email = uniqueEmail('resp');
      await register(page, email, 'Responsive Tester');
      const dashOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(dashOverflow).toBeLessThanOrEqual(1);
      await expect(page.getByRole('heading', { name: 'My resumes' })).toBeVisible();
      // The create control is reachable on every size.
      await expect(page.getByRole('button', { name: 'Create New Resume' }).first()).toBeVisible();
    });
  }
});

test.describe('links', () => {
  test('every internal link on the marketing pages resolves', async ({ page, request }) => {
    const seen = new Set<string>();
    for (const path of ['/', '/templates', '/pricing', '/features', '/about', '/contact', '/login', '/register', '/privacy', '/terms']) {
      await page.goto(path);
      const hrefs = await page.$$eval('a[href]', (as) => as.map((a) => (a as HTMLAnchorElement).getAttribute('href') ?? ''));
      for (const href of hrefs) {
        if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('http')) continue;
        seen.add(href.split('#')[0]);
      }
    }
    expect(seen.size).toBeGreaterThan(10);
    const failures: string[] = [];
    for (const href of seen) {
      const res = await request.get(href.startsWith('/') ? href : `/${href}`);
      if (res.status() >= 400) failures.push(`${href} → ${res.status()}`);
    }
    expect(failures).toEqual([]);
  });
});

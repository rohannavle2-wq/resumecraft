import type { Page } from '@playwright/test';

export function uniqueEmail(prefix = 'e2e') {
  return `${prefix}+${Date.now()}-${Math.floor(Math.random() * 1000)}@resumecraft.test`;
}

export const PASSWORD = 'Passw0rd123';

export async function register(page: Page, email: string, name = 'E2E Tester') {
  await page.goto('/register');
  await page.getByLabel('Full name').fill(name);
  await page.getByLabel('Work email').fill(email);
  await page.getByLabel('Password', { exact: false }).first().fill(PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();
  await page.waitForURL(/\/dashboard/, { timeout: 30_000 });
}

/** Reads the preview iframe's text content (the same HTML the PDF uses). */
export async function previewText(page: Page): Promise<string> {
  const frame = page.frameLocator('iframe[title="Resume preview"]').first();
  return (await frame.locator('body').innerText()).replace(/\s+/g, ' ');
}

import puppeteer from 'puppeteer-core';
import fs from 'node:fs';

const BASE = process.env.BASE ?? 'http://127.0.0.1:4000';
const OUT = '/tmp/shots';
fs.mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--force-device-scale-factor=1'],
});

async function shot(path: string, name: string, opts: { width?: number; height?: number; full?: boolean; wait?: number } = {}) {
  const page = await browser.newPage();
  await page.setViewport({ width: opts.width ?? 1280, height: opts.height ?? 900, deviceScaleFactor: 1 });
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle2', timeout: 45000 });
  await new Promise((r) => setTimeout(r, opts.wait ?? 1200));
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: opts.full ?? false });
  if (errors.length) console.log(`!! ${name} console errors:`, errors.slice(0, 5));
  console.log('shot', name);
  return page;
}

const landing = await shot('/', 'landing', { full: false });
await shot('/', 'landing-full', { full: true, width: 1280 });
await shot('/', 'landing-mobile', { width: 390, height: 844, full: false });
await shot('/templates', 'templates', { wait: 2000 });
await shot('/pricing', 'pricing');
await shot('/features', 'features');
await shot('/login', 'login');
await shot('/register', 'register', { width: 390, height: 844 });

// Log in through the UI
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 900 });
await page.goto(`${BASE}/login`, { waitUntil: 'networkidle2' });
await page.type('#email', 'demo@resumecraft.app');
await page.type('#password', 'ResumeDemo2026');
await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle2' }).catch(() => undefined), page.click('button[type=submit]')]);
await new Promise((r) => setTimeout(r, 2500));
console.log('after login url:', page.url());
await page.screenshot({ path: `${OUT}/dashboard.png` });
await page.setViewport({ width: 390, height: 844 });
await new Promise((r) => setTimeout(r, 800));
await page.screenshot({ path: `${OUT}/dashboard-mobile.png`, fullPage: false });

// Editor
await page.setViewport({ width: 1440, height: 950 });
await page.goto(`${BASE}/dashboard`, { waitUntil: 'networkidle2' });
await new Promise((r) => setTimeout(r, 1500));
const editHref = await page.$$eval('a[href*="/edit"]', (els) => (els[0] as HTMLAnchorElement)?.getAttribute('href'));
console.log('edit link', editHref);
if (editHref) {
  await page.goto(`${BASE}${editHref}`, { waitUntil: 'networkidle2' });
  await new Promise((r) => setTimeout(r, 2500));
  await page.screenshot({ path: `${OUT}/editor.png` });
  // switch to design step
  const buttons = await page.$$('nav[aria-label="Resume steps"] button');
  if (buttons[7]) { await buttons[7].click(); await new Promise((r) => setTimeout(r, 1200)); await page.screenshot({ path: `${OUT}/editor-design.png` }); }
  if (buttons[8]) { await buttons[8].click(); await new Promise((r) => setTimeout(r, 1000)); await page.screenshot({ path: `${OUT}/editor-review.png` }); }
}

await browser.close();

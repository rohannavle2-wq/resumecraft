import puppeteer from 'puppeteer-core';
const BASE = 'http://127.0.0.1:4000';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const pages = ['/', '/templates', '/pricing', '/features', '/login', '/register', '/about', '/contact', '/dashboard', '/settings', '/billing'];
for (const width of [390, 768, 1280]) {
  const page = await browser.newPage();
  await page.setViewport({ width, height: 900 });
  // sign in once for protected routes
  await page.goto(`${BASE}/login`, { waitUntil: 'networkidle2' });
  if (await page.$('#email')) {
    await page.type('#email', 'demo@resumecraft.app');
    await page.type('#password', 'ResumeDemo2026');
    await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle2' }).catch(() => undefined), page.click('button[type=submit]')]);
  }
  for (const path of pages) {
    await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle2', timeout: 40000 });
    await new Promise((r) => setTimeout(r, 700));
    const res = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    const bad = res.sw > res.cw + 1 ? `OVERFLOW ${res.sw}>${res.cw}` : 'ok';
    console.log(`${width} ${path} ${bad}`);
  }
  await page.close();
}
await browser.close();

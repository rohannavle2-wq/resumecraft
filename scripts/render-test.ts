import { renderResumeHtml } from '../shared/templates.js';
import { DEMO_CONTENT } from '../shared/demo.js';
import { TEMPLATES, TEMPLATE_MAP, defaultTheme } from '../shared/types.js';
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
});
fs.mkdirSync('/tmp/rc-shots', { recursive: true });
for (const t of TEMPLATES) {
  const theme = { ...defaultTheme(), templateId: t.id, accent: t.accent, font: t.font, density: t.density };
  const html = renderResumeHtml(DEMO_CONTENT, theme, { baseUrl: 'http://127.0.0.1:4999', forPrint: true });
  const page = await browser.newPage();
  await page.setViewport({ width: 794, height: 1123, deviceScaleFactor: 1 });
  await page.setContent(html, { waitUntil: 'networkidle0' });
  await page.screenshot({ path: `/tmp/rc-shots/${t.id}.png`, clip: { x: 0, y: 0, width: 794, height: 1123 } });
  const pdf = await page.pdf({ format: 'A4', printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
  fs.writeFileSync(`/tmp/rc-shots/${t.id}.pdf`, pdf);
  const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
  console.log(t.id, 'pdf pages:', pages, 'bytes', pdf.length);
  await page.close();
}
await browser.close();

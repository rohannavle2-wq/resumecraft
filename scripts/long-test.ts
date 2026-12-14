import { renderResumeHtml } from '../shared/templates.js';
import { DEMO_CONTENT } from '../shared/demo.js';
import { defaultTheme } from '../shared/types.js';
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';

const long = {
  ...DEMO_CONTENT,
  experience: [...DEMO_CONTENT.experience, ...DEMO_CONTENT.experience.map((e) => ({ ...e, id: e.id + 'b' })), ...DEMO_CONTENT.experience.map((e) => ({ ...e, id: e.id + 'c' }))],
};
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
for (const id of ['modern', 'developer'] as const) {
  const theme = { ...defaultTheme(), templateId: id };
  const html = renderResumeHtml(long, theme, { baseUrl: 'http://127.0.0.1:4999', forPrint: true });
  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: 'networkidle0' });
  const pdf = await page.pdf({ format: 'A4', printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
  fs.writeFileSync(`/tmp/rc-shots/long-${id}.pdf`, pdf);
  console.log(id, pdf.length);
  await page.close();
}
await browser.close();

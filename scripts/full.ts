import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const p = await b.newPage();
await p.setViewport({ width: 1280, height: 900 });
await p.goto('http://127.0.0.1:4000/', { waitUntil: 'networkidle2' });
// scroll through so whileInView animations run before the capture
const h = await p.evaluate(() => document.body.scrollHeight);
for (let y = 0; y < h; y += 700) {
  await p.evaluate((yy) => window.scrollTo(0, yy), y);
  await new Promise((r) => setTimeout(r, 120));
}
await p.evaluate(() => window.scrollTo(0, 0));
await new Promise((r) => setTimeout(r, 900));
console.log('page height', h);
await p.screenshot({ path: '/tmp/shots/land-full.png', fullPage: true });
await b.close();

import puppeteer, { type Browser } from 'puppeteer-core';
import { env } from './env';
import { ApiError } from './lib/http';

let browserPromise: Promise<Browser> | null = null;
let queued = 0;
const MAX_CONCURRENT = 2;

async function getBrowser(): Promise<Browser> {
  if (!browserPromise) {
    browserPromise = puppeteer
      .launch({
        executablePath: env.chromePath,
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--font-render-hinting=none',
          '--disable-lcd-text',
        ],
      })
      .catch((err) => {
        browserPromise = null;
        throw new ApiError(503, 'PDF_ENGINE_UNAVAILABLE', 'The PDF renderer could not start.', {
          hint: `Install Chrome or Chromium and point CHROME_PATH at it (currently ${env.chromePath}).`,
          detail: (err as Error).message,
        });
      });
  }
  return browserPromise;
}

export function pdfEngineAvailable(): boolean {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    return Boolean(env.chromePath);
  } catch {
    return false;
  }
}

/** Renders a full HTML document to an A4 PDF using headless Chromium. */
export async function htmlToPdf(html: string): Promise<Buffer> {
  if (queued >= MAX_CONCURRENT) {
    throw new ApiError(429, 'PDF_BUSY', 'The PDF renderer is busy. Try again in a few seconds.');
  }
  queued += 1;
  let page;
  try {
    const browser = await getBrowser();
    page = await browser.newPage();
    await page.setViewport({ width: 794, height: 1123, deviceScaleFactor: 1 });
    await page.setContent(html, { waitUntil: 'load', timeout: 30_000 });
    await page.waitForNetworkIdle({ idleTime: 400, timeout: 15_000 }).catch(() => undefined);
    // Wait for webfonts so the PDF matches the preview rather than a fallback face.
    await page.evaluate(() => document.fonts.ready.then(() => true));
    const buf = await page.pdf({
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
    });
    return Buffer.from(buf);
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(500, 'PDF_FAILED', 'The PDF could not be generated. Please try again.', {
      detail: (err as Error).message,
    });
  } finally {
    queued -= 1;
    if (page) await page.close().catch(() => undefined);
  }
}

export async function shutdownPdf(): Promise<void> {
  if (!browserPromise) return;
  const b = await browserPromise.catch(() => null);
  browserPromise = null;
  await b?.close().catch(() => undefined);
}

/* A few lines shared by the browser suites. */
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
export const { chromium } = createRequire(import.meta.url)('playwright');
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const url = p => pathToFileURL(path.join(ROOT, p)).href;

/** A fresh visitor on `file`; page errors fail the test that caused them. */
export async function open(browser, file, { width = 1400, height = 900, hash = '' } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, acceptDownloads: true,
    permissions: ['clipboard-read', 'clipboard-write'] });
  ctx.setDefaultTimeout(5000);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  await page.goto(url(file) + hash);
  await settle(page);
  return page;
}
/** Redraws happen on the next frame. */
export const settle = page => page.evaluate(() =>
  new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
export const code = page => page.locator('#pg-out').textContent();

/* The demo site, served from a subfolder as GitHub Pages does. */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium, ROOT } from './util.mjs';

const TYPES = { '.html': 'text/html', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const BASE = '/web-playground/';
let browser, server, home;
before(async () => {
  execFileSync('node', [path.join(ROOT, 'scripts/site.mjs')]);
  server = http.createServer((req, res) => {
    const p = new URL(req.url, 'http://x').pathname;
    const file = path.join(ROOT, 'out/site', p.slice(BASE.length) + (p.endsWith('/') ? 'index.html' : ''));
    if (!p.startsWith(BASE) || !fs.existsSync(file)) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'text/plain' }).end(fs.readFileSync(file));
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  home = `http://127.0.0.1:${server.address().port}${BASE}`;
  browser = await chromium.launch();
});
after(async () => { await browser.close(); server.close(); });

async function visit(url, opts) {
  const ctx = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'], ...opts });
  ctx.setDefaultTimeout(5000);
  const page = await ctx.newPage();
  page.problems = [];
  page.on('pageerror', e => page.problems.push(e.message));
  page.on('response', r => {
    if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) page.problems.push(r.status() + ' ' + r.url());
  });
  await page.goto(url, { waitUntil: 'networkidle' });
  return page;
}

test('the home page opens every example, and nothing is missing', async () => {
  const page = await visit(home);
  await page.evaluate(() => document.querySelectorAll('img').forEach(i => { i.loading = 'eager'; }));
  await page.waitForFunction(() => [...document.images].every(i => i.complete && i.naturalWidth));
  assert.ok(await page.evaluate(() => document.fonts.check('40px "Geist Pixel"')));
  const links = await page.locator('main a').evaluateAll(as =>
    [...new Set(as.map(a => a.href))].filter(h => h.startsWith(location.origin)));
  assert.equal(links.length, 4);
  assert.deepEqual(page.problems, []);
  for (const link of links) {
    const example = await visit(link);
    assert.ok(await example.title());
    assert.ok(await example.locator('button').count() > 0, link);
    assert.deepEqual(example.problems, [], link);
    await example.context().close();
  }
});

test('the prompt can be copied', async () => {
  const page = await visit(home);
  await page.click('#copy');
  await page.waitForFunction(() => document.getElementById('copied').textContent === 'Copied');
  assert.match(await page.evaluate(() => navigator.clipboard.readText()), /^Read https:.*showcase-a-library\.md/);
});

test('the home page fits a phone', async () => {
  const page = await visit(home, { viewport: { width: 375, height: 800 } });
  // The body hides what sticks out, so measure the parts themselves.
  const wide = await page.evaluate(() => [...document.querySelectorAll('h1,h2,p,img,.button,.source,.prompt')]
    .filter(e => e.getBoundingClientRect().right > innerWidth + 1).length);
  assert.equal(wide, 0);
});

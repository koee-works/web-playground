/* Screenshots of a page in fixed states, for before-and-after comparison.
   node test/shots.mjs <page.html> <out-dir> */
import { createRequire } from 'node:module';
import path from 'node:path';
import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const [page_, out] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const url = 'file://' + path.resolve(page_);
const b = await chromium.launch();
await Promise.all(Object.entries({ desktop: [1400, 900], tablet: [820, 1000], phone: [390, 844] }).map(async ([size, vp]) => {
  const ctx = await b.newContext({ viewport: { width: vp[0], height: vp[1] }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  // The Studio picks its page algorithm at random; pin it.
  await ctx.addInitScript(() => { Math.random = () => 0; });
  ctx.setDefaultTimeout(5000);
  const p = await ctx.newPage();
  p.on('pageerror', e => { console.log('ERROR', size, e.message); process.exitCode = 1; });
  await p.goto(url); await p.waitForTimeout(700);
  const shot = n => p.screenshot({ path: path.join(out, size + '-' + n + '.png') });
  await shot('chooser');
  await p.click('.choice[data-mode="baked"]'); await p.waitForTimeout(400); await shot('baked');
  if (size === 'phone') {
    for (const s of ['pg-character', 'pg-elevation', 'pg-apply', 'drawer']) {
      await p.click('#sheetbar [data-sheet="' + s + '"]'); await p.waitForTimeout(150); await shot('sheet-' + s);
      await p.keyboard.press('Escape');
    }
  } else {
    await p.selectOption('#algorithm', 'halftone'); await p.waitForTimeout(300); await shot('halftone');
    await p.click('#states .chip:nth-child(2)'); await p.waitForTimeout(300); await shot('hover-state');
    await p.click('[data-view="theme"]'); await p.waitForTimeout(400); await shot('board');
    await p.click('.menu:nth-child(4) > button'); await p.waitForTimeout(100); await shot('menu');
    await p.keyboard.press('Escape');
    await p.click('.sw[data-id="phosphor"]'); await p.waitForTimeout(400); await shot('phosphor');
  }
  await ctx.close();
}));
await b.close();

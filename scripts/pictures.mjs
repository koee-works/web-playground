#!/usr/bin/env node
/* Take the pictures in docs/images/ again, after the examples change how they
   look. The README and the site's home page both use them.
     node scripts/pictures.mjs
   Needs Playwright's Chromium, and ffmpeg for the WebP files and the clip. */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium, ROOT, url, settle } from '../test/util.mjs';

const out = path.join(ROOT, 'docs', 'images');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pictures-'));
const ffmpeg = (...args) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args]);
fs.mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
async function open(name, scale) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 860 }, deviceScaleFactor: scale });
  await page.goto(url(`examples/${name}/index.html`));
  await page.evaluate(() => document.fonts.ready);
  await settle(page);
  return page;
}

const setUp = {
  'dither-shadow': page => page.click('.choice[data-mode="baked"]'),
  'geist-pixel': () => {},
  'traffic-hotspots': () => {}
};
for (const [name, prepare] of Object.entries(setUp)) {
  const page = await open(name, 2);
  await prepare(page);
  await page.waitForTimeout(600);
  const png = path.join(tmp, name + '.png');
  await page.screenshot({ path: png });
  ffmpeg('-i', png, '-vf', 'scale=1600:-1:flags=lanczos', '-quality', '86', path.join(out, name + '.webp'));
  await page.close();
}

/* The clip: the evening rush playing on the map, one picture for each step of
   the page's own clock. */
const FPS = 10, SECONDS = 7;
const page = await browser.newPage({ viewport: { width: 1200, height: 860 }, deviceScaleFactor: 1 });
await page.clock.install();
await page.goto(url('examples/traffic-hotspots/index.html'));
await page.clock.runFor(500);
await page.getByRole('button', { name: /^Play/ }).first().click();
for (let i = 0; i < FPS * SECONDS; i++) {
  await page.clock.runFor(1000 / FPS);
  await page.screenshot({ path: path.join(tmp, `clip-${String(i).padStart(3, '0')}.png`) });
}
ffmpeg('-framerate', String(FPS), '-i', path.join(tmp, 'clip-%03d.png'),
  '-vf', 'scale=960:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=none:diff_mode=rectangle',
  path.join(out, 'playing.gif'));

await browser.close();
fs.rmSync(tmp, { recursive: true });
for (const f of fs.readdirSync(out)) console.log(`  docs/images/${f}  ${(fs.statSync(path.join(out, f)).size / 1024).toFixed(0)} kB`);

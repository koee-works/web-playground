#!/usr/bin/env node
/* Bundle a library page into one folder that can be served or published.
     node scripts/bundle.mjs examples/dither-shadow     → out/dither-shadow/
   Stylesheets and scripts are inlined as they are, unminified. Files that a
   stylesheet points at are copied beside the page. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Write the page in `dir` to the folder `out`, replacing what is there. */
export function bundle(dir, out) {
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });

  const read = (href, from) => fs.readFileSync(path.resolve(from, href), 'utf8');

  function css(href) {
    const base = path.dirname(path.resolve(dir, href));
    return read(href, dir).replace(/url\("(?!data:|https?:)([^"]+)"\)/g, (_, u) => {
      const to = path.join('fonts', path.basename(u));
      fs.mkdirSync(path.join(out, 'fonts'), { recursive: true });
      fs.copyFileSync(path.resolve(base, u), path.join(out, to));
      // The fonts' license has to travel with them.
      const license = path.resolve(base, path.dirname(u), 'OFL.txt');
      if (fs.existsSync(license)) fs.copyFileSync(license, path.join(out, 'fonts', 'OFL.txt'));
      return `url("${to}")`;
    });
  }

  const html = read('index.html', dir)
    .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, h) => `<style>\n${css(h)}</style>`)
    .replace(/<script src="([^"]+)"><\/script>/g, (_, h) => {
      const js = read(h, dir);
      if (/<\/script/i.test(js)) throw new Error(h + ' contains a closing script tag');
      return `<script>\n${js}</script>`;
    });
  fs.writeFileSync(path.join(out, 'index.html'), html);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2];
  if (!dir) { console.error('usage: node scripts/bundle.mjs <page folder>'); process.exit(1); }
  const out = path.join('out', path.basename(dir));
  bundle(dir, out);
  for (const f of fs.readdirSync(out, { recursive: true })) {
    const p = path.join(out, f);
    if (fs.statSync(p).isFile()) console.log(`  ${p}  ${(fs.statSync(p).size / 1024).toFixed(1)} kB`);
  }
}

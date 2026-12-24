#!/usr/bin/env node
/* Build the public demo site.
     node scripts/site.mjs     → out/site/
   The home page is site/. Each example becomes a folder beside it, bundled
   the same way as `npm run bundle`. Every link is relative, so the site works
   at any address, GitHub Pages' /web-playground/ included. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundle } from './bundle.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const at = (...p) => path.join(root, ...p);
const out = at('out', 'site');

bundle(at('site'), out);
fs.cpSync(at('docs', 'images'), path.join(out, 'images'), { recursive: true });
// The licenses of the code, icons and fonts travel with the copies.
for (const f of ['LICENSE', 'THIRD-PARTY-NOTICES.md']) fs.copyFileSync(at(f), path.join(out, f));

const examples = fs.readdirSync(at('examples')).filter(d => fs.existsSync(at('examples', d, 'index.html')));
for (const d of examples) bundle(at('examples', d), path.join(out, d));
console.log(`out/site/  home page and ${examples.length} examples: ${examples.join(', ')}`);

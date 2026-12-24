/* Playground itself, checked on examples and small pages made here, so
   nothing in this file depends on a real library. */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium, ROOT, url, open, settle, code } from './util.mjs';

let browser;
before(async () => { browser = await chromium.launch(); });
after(() => browser.close());

const BOX = 'examples/box-shadow/index.html';

/** The example's page with another definition mounted in it. */
async function made(def, opts) {
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 800 }, ...opts });
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  const src = f => fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');
  await page.goto(url(BOX));
  await page.setContent(`<!DOCTYPE html><html><head><style>${src('playground.css')}</style></head><body></body></html>`);
  for (const f of ['playground.js', 'settings.js', 'page.js']) await page.addScriptTag({ content: src(f) });
  await page.evaluate(d => { localStorage.clear(); (0, eval)(`Playground.page(${d})`); }, def);
  await settle(page);
  return page;
}
const ABOUT = `about: { name: 'Thing' }, code: v => [{ name: 'CSS', text: JSON.stringify(v) }]`;

test('the source names no library', () => {
  for (const f of ['playground.js', 'settings.js', 'page.js', 'playground.css']) {
    assert.doesNotMatch(fs.readFileSync(path.join(ROOT, 'src', f), 'utf8'), /dither|geist|glyph|--ds-/i, f);
  }
});

test('parts a page does not use are not drawn', async () => {
  const p = await open(browser, BOX);
  assert.equal(await p.locator('#controlbar').count(), 0);
  assert.equal(await p.locator('.tabsbar').count(), 0);
  assert.equal(await p.locator('#pg-views').count(), 0, 'one preview needs no switcher');
  assert.equal(await p.locator('#pg-snips').isVisible(), false, 'one snippet needs no tabs');
  assert.equal(await p.locator('#rail').isVisible(), true, 'a centered preview has surface and scale');

  const q = await made(`{ ${ABOUT}, previews: [{ name: 'A', surfaces: false, zoom: false, render() {} }] }`);
  assert.equal(await q.locator('#rail').isVisible(), false, 'an empty rail leaves');
  assert.equal(Math.round((await q.locator('.stage').boundingBox()).x), 0, 'the canvas takes its room');
  assert.deepEqual(q.errors, []);
});

test('a slider, its field and the code agree', async () => {
  const p = await open(browser, BOX);
  await p.locator('input[type=range][aria-label="Offset"]').fill('30');
  await settle(p);
  assert.equal(await p.locator('.num[aria-label="Offset"]').inputValue(), '30');
  assert.match(await code(p), /0 30px 30px/);
  await p.locator('.num[aria-label="Offset"]').fill('9999');
  await settle(p);
  assert.match(await code(p), /0 30px/, 'out of range is not taken while typing');
  await p.locator('.num[aria-label="Offset"]').blur();
  await settle(p);
  assert.match(await code(p), /0 60px/, 'and is clamped once left');
});

test('a preview-only setting changes the preview and never reaches the code', async () => {
  const p = await open(browser, BOX);
  const was = await code(p);
  await p.locator('input[type=range][aria-label="Preview Corners"]').fill('20');
  await settle(p);
  assert.equal(await p.locator('.demo').evaluate(e => e.style.borderRadius), '20px');
  assert.equal(await code(p), was);
  const q = await made(`{ ${ABOUT}, previews: [{ name: 'A', render() {} }], presets: { items: [{ name: 'x' }] },
    settings: [{ id: 'a', type: 'switch', label: 'a', default: true },
               { id: 'b', type: 'text', label: 'b', default: 'secret', previewOnly: true }],
    code: (v, c) => [{ name: 'x', text: JSON.stringify([v, c.values, c.items]) }] }`);
  assert.doesNotMatch(await code(q), /secret|"b"/);
});

test('undo and redo; one drag is one step; reset is undoable', async () => {
  const p = await open(browser, BOX);
  const start = await code(p);
  const r = p.locator('input[type=range][aria-label="Offset"]');
  for (const v of ['20', '25', '40']) await r.fill(v);
  await settle(p);
  const moved = await code(p);
  await p.keyboard.press('Control+z'); await settle(p);
  assert.equal(await code(p), start);
  await p.keyboard.press('Control+Shift+z'); await settle(p);
  assert.equal(await code(p), moved);
  await p.click('[data-reset]'); await settle(p);
  assert.equal(await code(p), start);
  assert.equal(await p.locator('[data-reset]').isDisabled(), true);
  await r.focus(); await p.keyboard.press('Control+z'); await settle(p);
  assert.equal(await code(p), moved);
});

test('settings survive a reload', async () => {
  const p = await open(browser, BOX);
  await p.locator('input[type=range][aria-label="Blur"]').fill('77');
  await settle(p);
  await p.click('#dock-fold');
  await p.reload(); await settle(p);
  assert.match(await code(p), /77px/);
  assert.equal(await p.locator('#dockbody').isVisible(), false, 'and so does a folded column');
  // A phone has sheets, whatever the column was.
  await p.setViewportSize({ width: 390, height: 800 });
  await p.click('#sheetbar button >> nth=0');
  assert.ok(await p.locator('#dockbody').isVisible());
  assert.deepEqual(p.errors, []);
});

test('a shared link opens the same settings, and a bad one is harmless', async () => {
  const p = await open(browser, BOX);
  await p.locator('input[type=range][aria-label="Blur"]').fill('55');
  await settle(p);
  await p.click('#pg-share');
  const link = await p.evaluate(() => navigator.clipboard.readText());
  const hash = new URL(link).hash;
  assert.match(hash, /^#[A-Za-z0-9-]+$/, 'only characters a hosted page may carry');
  const q = await open(browser, BOX, { hash });
  assert.match(await code(q), /55px/);

  const hex = o => '#s-' + Buffer.from(JSON.stringify(o)).toString('hex');
  for (const bad of ['#s-zz', '#s-7b', hex(null), hex({ v: { blur: 'x', y: 1e9, color: 'red;}' } })]) {
    const b = await open(browser, BOX, { hash: bad });
    assert.deepEqual(b.errors, [], bad);
    assert.match(await code(b), /0 (12|60)px 30px #777777/, bad);
  }
});

test('presets: add, rename, delete, undo, save and load', async () => {
  const p = await made(`{ ${ABOUT}, id: 'thing', previews: [{ name: 'A', render() {} }],
    settings: [{ id: 'a', type: 'slider', label: 'a', min: 0, max: 9, default: 1 }],
    presets: { noun: 'look', items: [{ name: 'One', values: { a: 2 } }, { name: 'Two', values: { a: 3 } }] } }`,
    { acceptDownloads: true });
  const names = () => p.locator('.tab').allTextContents();
  assert.deepEqual(await names(), ['One', 'Two']);
  await p.click('.tab-add'); await settle(p);
  assert.deepEqual(await names(), ['One', 'One 2', 'Two']);
  await p.fill('#pg-item-name', '<b>Mine</b>'); await settle(p);
  assert.deepEqual(await names(), ['One', '<b>Mine</b>', 'Two'], 'a name is text');

  const menu = async (m, label) => {
    await p.click(`#menus .menu > button:text-is("${m}")`);
    await p.click(`.menu[data-open] [role=menuitem]:has-text("${label}")`);
    await settle(p);
  };
  const [file] = await Promise.all([p.waitForEvent('download'), menu('File', 'Save Looks')]);
  const saved = await file.path();
  await menu('File', 'Delete Look');
  assert.deepEqual(await names(), ['One', 'Two']);
  await menu('Edit', 'Undo');
  assert.equal((await names()).length, 3);
  await menu('Edit', 'Redo');
  await p.setInputFiles('#pg-file', saved);
  await p.waitForFunction(() => document.querySelectorAll('.tab').length === 3);
  await p.setInputFiles('#pg-file', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('[1]') });
  await p.waitForFunction(() => /no Thing looks/.test(document.querySelector('#toast').textContent));
  assert.equal((await names()).length, 3, 'a wrong file changes nothing');
  assert.deepEqual(p.errors, []);
});

test('every setting type works, and `when` hides a row', async () => {
  const p = await made(`{ ${ABOUT}, previews: [{ name: 'A', render() {} }], settings: [
    { id: 'menu', type: 'choice', label: 'menu', default: 1, options: [{ value: 1, label: 'one' }, { value: 2, label: 'two' }] },
    { id: 'seg', type: 'choice', as: 'segment', label: 'seg', default: 'a', options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }] },
    { id: 'n', type: 'number', label: 'n', min: 0, max: 5, default: 1, when: v => v.seg === 'b' },
    { id: 'on', type: 'switch', label: 'on', default: false },
    { id: 'c', type: 'color', label: 'c', auto: 'theme', default: 'auto' },
    { id: 't', type: 'text', rows: 3, label: 't', default: '' },
    { id: 's', type: 'slider', label: 's', min: 0, max: 100, default: 0, stops: [{ value: 40, label: 'Forty' }] } ] }`);
  const row = id => p.locator(`[data-setting="${id}"]`);
  assert.equal(await row('n').isVisible(), false);
  await row('menu').locator('select').selectOption({ label: 'two' });
  await row('seg').getByText('B', { exact: true }).click();
  await settle(p);
  assert.equal(await row('n').isVisible(), true);
  await row('on').locator('input').check();
  await row('c').getByText('custom').click(); await settle(p);
  await row('t').locator('textarea').fill('hi');
  await row('s').getByText('Forty').click();
  await settle(p);
  const v = JSON.parse(await code(p));
  assert.deepEqual({ ...v, c: /^#/.test(v.c) }, { menu: 2, seg: 'b', n: 1, on: true, c: true, t: 'hi', s: 40 });
});

test('a tall preview scrolls inside the canvas', async () => {
  const p = await made(`{ ${ABOUT}, previews: [
    { name: 'Tall', layout: 'page', render(el) { el.style.height = '5000px'; } },
    { name: 'Board', layout: 'board', render(el) { el.textContent = 'b'; } }] }`);
  const bottom = await p.locator('.statusbar').evaluate(e => e.getBoundingClientRect().bottom);
  assert.equal(Math.round(bottom), 800, 'the status bar stays in the window');
  assert.ok(await p.locator('#canvas').evaluate(e => e.scrollHeight > e.clientHeight));
  assert.equal(await p.locator('#rail').isVisible(), false);
  await p.click('[data-view="board"]'); await settle(p);
  assert.equal(await p.locator('#bg-seg').isVisible(), true);
  assert.equal(await p.locator('#zoom-seg').isVisible(), false);
});

test('a page preview fills the canvas, whatever is in it', async () => {
  const p = await made(`{ ${ABOUT}, previews: [
    { name: 'Page', layout: 'page', render(el) { el.innerHTML = '<iframe style="display:block;width:100%"></iframe>'; } }] }`);
  assert.deepEqual(await p.evaluate(() => {
    const c = document.querySelector('#canvas'), f = c.querySelector('iframe');
    return [f.offsetWidth, f.offsetLeft];
  }), [await p.locator('#canvas').evaluate(e => e.clientWidth), 0]);
});

test('a page can bring its own pairings and accent', async () => {
  const p = await made(`{ ${ABOUT}, previews: [{ name: 'A', render() {} }], accent: { light: '#aa0000', dark: '#ffaaaa' },
    pairings: ['paper', { id: 'night', name: 'Night', page: '#000011', panel: '#111122', well: '#000000', ink: '#ffffff' }] }`);
  assert.equal(await p.locator('.sw').count(), 2);
  const accent = () => p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim());
  assert.equal(await accent(), '#aa0000');
  await p.click('.sw[data-id="night"]');
  assert.equal(await accent(), '#ffaaaa');
});

for (const file of [BOX]) {
  test('phone: panels and code open as sheets, nothing hangs off the side', async () => {
    const p = await open(browser, file, { width: 390, height: 844 });
    for (const s of await p.locator('#sheetbar button').all()) {
      await s.click();
      assert.equal(await s.getAttribute('aria-pressed'), 'true');
    }
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390);
    assert.equal(await p.locator('#pg-copy').isVisible(), true);
    assert.deepEqual(p.errors, []);
  });
}

test('a closed drawer has even space above and below its buttons', async () => {
  const p = await open(browser, BOX);
  await p.click('#drawer-toggle');
  await settle(p);
  const [above, below] = await p.evaluate(() => {
    const d = document.querySelector('#drawer').getBoundingClientRect();
    const b = document.querySelector('#pg-copy').getBoundingClientRect();
    return [b.top - d.top - 1, d.bottom - b.bottom];
  });
  assert.ok(above >= 6 && Math.abs(above - below) <= 1, above + ' above, ' + below + ' below');
});

test('the preview switcher never covers a preview', async () => {
  const p = await made(`{ ${ABOUT}, previews: [
    { name: 'A', render() {} },
    { name: 'Tall', layout: 'page', render(el) { el.innerHTML = '<div style="height:3000px"></div>'; } }] }`);
  await p.click('#pg-views button:nth-child(2)');
  await settle(p);
  const gap = await p.evaluate(() => {
    const c = document.querySelector('#canvas');
    c.scrollTop = 500;
    return c.getBoundingClientRect().top - document.querySelector('#pg-views').getBoundingClientRect().bottom;
  });
  assert.ok(gap >= 0, 'overlaps by ' + -gap);
});

test('both handles resize on drag and reset on double-click', async () => {
  const p = await open(browser, BOX);
  for (const [grip, box, side, dx, dy] of [
    ['#dock-grip', '#dock', 'width', -60, 0], ['#drawer-grip', '#drawer', 'height', 0, -60]]) {
    const size = async () => (await p.locator(box).boundingBox())[side];
    const start = await size();
    const g = await p.locator(grip).boundingBox();
    const x = g.x + g.width / 2, y = g.y + g.height / 2;
    await p.mouse.move(x, y);
    await p.mouse.down();
    await p.mouse.move(x + dx, y + dy);
    await p.mouse.up();
    assert.ok(await size() > start + 40, box + ' grew');
    await p.dblclick(grip);
    assert.equal(await size(), start, box + ' went back');
  }
});

test('a tab\'s x deletes that preset, keeps the current one, and can be undone', async () => {
  const p = await made(`{ ${ABOUT}, previews: [{ name: 'A', render() {} }],
    presets: { noun: 'style', items: [{ name: 'One' }, { name: 'Two' }, { name: 'Three' }] } }`);
  const names = () => p.locator('.tab').allTextContents();
  const on = () => p.locator('.tab[aria-selected="true"]').textContent();
  await p.click('.tab >> text=Three'); await settle(p);
  await p.click('[aria-label="Delete One"]'); await settle(p);
  assert.deepEqual(await names(), ['Two', 'Three']);
  assert.equal(await on(), 'Three');
  await p.click('[aria-label="Delete Three"]'); await settle(p);
  assert.deepEqual(await names(), ['Two']);
  assert.equal(await p.locator('.tab-close').count(), 0, 'the last one stays');
  await p.click('#menus .menu > button:text-is("Edit")');
  await p.click('.menu[data-open] [role=menuitem]:has-text("Undo")'); await settle(p);
  assert.deepEqual(await names(), ['Two', 'Three']);
  assert.deepEqual(p.errors, []);
});

test('number fields step with their arrows, up to the limit', async () => {
  const p = await open(browser, BOX);
  const num = p.locator('.num[aria-label="Offset"]');
  const [up, down] = await p.locator('.stepper', { has: num }).locator('button').all();
  await up.click(); await settle(p);
  assert.equal(await num.inputValue(), '13');
  assert.match(await code(p), /0 13px/);
  await down.click(); await down.click(); await settle(p);
  assert.match(await code(p), /0 11px/);
  await down.hover();
  await p.mouse.down(); await p.waitForTimeout(1600); await p.mouse.up();
  assert.equal(await num.inputValue(), '0', 'holding repeats and stops at the limit');
});

test('tabs can be reordered by dragging, with the keyboard and from the menu', async () => {
  const p = await made(`{ ${ABOUT}, previews: [{ name: 'A', render() {} }],
    presets: { noun: 'style', items: ['One', 'Two', 'Three', 'Four'].map(name => ({ name })) } }`);
  const names = async () => (await p.locator('.tab').allTextContents()).join(' ');
  const on = () => p.locator('.tab[aria-selected="true"]').textContent();
  const mid = async name => {
    const b = await p.locator(`.tab:text-is("${name}")`).boundingBox();
    return [b.x + b.width / 2, b.y + b.height / 2];
  };
  const drag = async (from, to, before) => {
    const [x, y] = await mid(from), [tx] = await mid(to);
    await p.mouse.move(x, y); await p.mouse.down();
    await p.mouse.move((x + tx) / 2, y); await p.mouse.move(tx + (tx > x ? 12 : -12), y + 4);
    if (before) await before();
    await p.mouse.up(); await settle(p);
  };
  await drag('One', 'Three');
  assert.equal(await names(), 'Two Three One Four');
  assert.equal(await on(), 'One', 'the style being edited stays in front');
  await drag('Four', 'Two');
  assert.equal(await names(), 'Four Two Three One');
  assert.equal(await on(), 'One', 'a drag is not a click');
  await drag('Four', 'One', () => p.keyboard.press('Escape'));
  assert.equal(await names(), 'Four Two Three One', 'Escape puts it back');
  await p.click('.tab:text-is("Two")'); await settle(p);
  assert.equal(await on(), 'Two', 'a click still selects');
  await p.keyboard.press('Shift+ArrowRight'); await settle(p);
  await p.keyboard.press('Shift+ArrowRight'); await settle(p);
  assert.equal(await names(), 'Four Three One Two', 'the focus moves along');
  const menu = async (m, label) => {
    await p.click(`#menus .menu > button:text-is("${m}")`);
    await p.click(`.menu[data-open] [role=menuitem]:has-text("${label}")`);
    await settle(p);
  };
  await menu('File', 'Move Style Left');
  assert.equal(await names(), 'Four Three Two One');
  await menu('Edit', 'Undo');
  assert.equal(await names(), 'Four Three One Two');
  assert.deepEqual(p.errors, []);
});

test('a held finger reorders tabs; a quick swipe does not', async () => {
  const p = await made(`{ ${ABOUT}, previews: [{ name: 'A', render() {} }],
    presets: { noun: 'style', items: ['One', 'Two', 'Three'].map(name => ({ name })) } }`, { hasTouch: true });
  const names = async () => (await p.locator('.tab').allTextContents()).join(' ');
  const cdp = await p.context().newCDPSession(p);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const a = await p.locator('.tab').nth(0).boundingBox(), c = await p.locator('.tab').nth(2).boundingBox();
  const y = a.y + a.height / 2, x = a.x + 20, to = c.x + c.width;
  for (const [hold, want] of [[0, 'One Two Three'], [450, 'Two Three One']]) {
    await touch('touchStart', x, y);
    await p.waitForTimeout(hold);
    for (let i = 1; i <= 6; i++) await touch('touchMove', x + (to - x) * i / 6, y);
    await touch('touchEnd');
    await settle(p);
    assert.equal(await names(), want);
  }
});

test('an icon can be a whole SVG file, and keeps how it says to be drawn', async () => {
  const p = await made(`{ ${ABOUT}, previews: [{ name: 'A', render() {} }],
    icons: { line: '<svg width="24" height="24" stroke-width="1.5" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">\\n<path d="M9 6L15 12" stroke="currentColor"/>\\n</svg>' },
    groups: [{ id: 'g', name: 'G', icon: 'line' }], settings: [{ id: 'a', type: 'slider', label: 'a', min: 0, max: 9, default: 1 }] }`);
  const icon = p.locator('#dockrail [aria-label="G"] svg');
  assert.deepEqual(await icon.evaluate(e => [e.getAttribute('viewBox'), e.getAttribute('fill'), e.getAttribute('stroke-width'),
    e.clientWidth, e.children.length, e.querySelectorAll('svg').length]), ['0 0 24 24', 'none', '1.5', 16, 1, 0]);
  assert.deepEqual(p.errors, []);
});

test('every icon takes its color from the theme', async () => {
  // One icon says nothing about color, as a library's might.
  const p = await made(`{ ${ABOUT}, previews: [{ name: 'A', render() {} }],
    icons: { plain: '<path d="M4 4h20v20H4z"/>' }, groups: [{ id: 'g', name: 'G', icon: 'plain' }],
    settings: [{ id: 'a', type: 'slider', label: 'a', min: 0, max: 9, default: 1 }],
    presets: { items: [{ name: 'One' }, { name: 'Two' }] } }`, { viewport: { width: 390, height: 800 } });
  const n = await p.locator('.sw').count();
  assert.ok(n > 1);
  for (let i = 0; i < n; i++) {
    const wrong = await p.evaluate(i => {
      document.querySelectorAll('.sw')[i].click();
      return [...document.querySelectorAll('.playground svg:not(.sw svg) path')].filter(e => {
        const s = getComputedStyle(e);
        return [s.fill, s.stroke].some(c => c !== 'none' && c !== s.color);
      }).map(e => e.outerHTML);
    }, i);
    assert.deepEqual(wrong, []);
  }
});

test('panel icons sit in a notch no taller than they need, or in a full strip', async () => {
  for (const [where, full] of [['', false], [`panelIcons: 'side',`, true]]) {
    const p = await made(`{ ${ABOUT}, ${where} previews: [{ name: 'A', render() {} }] }`);
    const icons = await p.locator('#dockrail').boundingBox(), body = await p.locator('#dockbody').boundingBox();
    assert.ok(icons.x + icons.width <= body.x, 'beside the panels');
    assert.equal(icons.height === body.height, full);
    await p.click('#dockrail [data-pg] >> nth=0');
    assert.equal(await p.locator('.pg').first().getAttribute('data-open'), 'false', 'an icon folds its panel');
  }
});

test('the icon notch lies over the resize handle and covers nothing else', async () => {
  const p = await made(`{ ${ABOUT}, previews: [
    { name: 'Tall', layout: 'page', render(el) { el.innerHTML = '<div style="height:3000px"></div>'; } }] }`);
  const box = s => p.locator(s).boundingBox();
  // The drawer as tall as it goes.
  const g = await box('#drawer-grip');
  await p.mouse.move(g.x + 50, g.y + 5); await p.mouse.down(); await p.mouse.move(g.x + 50, 0); await p.mouse.up();
  const notch = await box('#dockrail'), canvas = await box('#canvas'), dock = await box('#dock');
  const grip = await box('#dock-grip'), drawer = await box('#drawer');
  assert.ok(canvas.x + canvas.width <= notch.x, 'clear of the preview');
  assert.ok(notch.y + notch.height <= drawer.y, 'clear of the drawer');
  assert.ok(Math.abs(notch.x + notch.width - dock.x) <= 1.5, 'against the panels');
  assert.ok(Math.abs(grip.x + grip.width - dock.x) <= 1, 'so is the handle');
  assert.ok(notch.x < grip.x, 'the handle runs behind it');
});

test('the column of panels folds away and leaves its icons, at any width with a column', async () => {
  for (const side of ['', `panelIcons: 'side',`]) for (const width of [1440, 800]) {
    const p = await made(`{ ${ABOUT}, ${PANELS} ${side} previews: [{ name: 'A', render() {} }] }`);
    await p.setViewportSize({ width, height: 900 });
    const box = s => p.locator(s).boundingBox(), fold = p.locator('#dock-fold');
    const before = await box('#canvas');
    await fold.click();
    assert.equal(await p.locator('#dockbody').isVisible(), false);
    const icons = await box('#dockrail'), after = await box('#canvas');
    assert.ok(Math.abs(icons.x + icons.width - width) <= 1, 'icons at the window\'s edge');
    assert.ok(after.width * after.height > before.width * before.height * 1.2, 'a larger preview');
    assert.ok(after.x + after.width <= icons.x, 'clear of the icons');
    assert.ok((await box('.stage')).height > 700, 'and its full height');
    assert.equal(await p.locator('#dockrail [data-pg]').count(), 5);
    assert.equal(await p.locator('#dockrail [aria-selected="true"]').count(), 0, 'none showing');
    // An icon brings it back at its panel.
    assert.equal(await fold.getAttribute('aria-expanded'), 'false');
    await p.click('#dockrail [aria-label="Line"]');
    assert.ok(await p.locator('#panel-line .pg-body').isVisible());
    assert.deepEqual(await box('#canvas'), before);
    await p.click('.menu button:text-is("View")'); await p.click('.menu-pop button:text-is("Settings Column")');
    assert.equal(await fold.getAttribute('aria-expanded'), 'false', 'from the menu too');
    assert.deepEqual(p.errors, []);
  }
});

test('the status bar gives the preview\'s hint and the library\'s facts, not "Ready"', async () => {
  const p = await made(`{ ${ABOUT}, facts: ['2 kB', 'MIT'], previews: [
    { name: 'A', hint: 'About A.', render() {} }, { name: 'B', render() {} }] }`);
  const bar = async () => (await p.locator('.statusbar').innerText()).replace(/\s+/g, ' ').trim();
  assert.equal(await bar(), 'A About A. 2 kB · MIT');
  await p.click('#pg-views button >> nth=1'); await settle(p);
  assert.equal(await bar(), 'B 2 kB · MIT');
});

const PANELS = `groups: [
    { id: 'size', name: 'Size', category: 'Layout' }, { id: 'fill', name: 'Fill', category: 'Color' },
    { id: 'space', name: 'Space', category: 'Layout' }, { id: 'line', name: 'Line', category: 'Color' }],`;

test('categories keep their panels and their icons together, in one order', async () => {
  const p = await made(`{ ${ABOUT}, ${PANELS} previews: [{ name: 'A', render() {} }] }`);
  const read = s => p.locator(s).evaluateAll(l => l.map(e => e.matches('.pg') ? e.querySelector('.pg-toggle').textContent
    : e.matches('.notch') ? [...e.children].map(b => b.getAttribute('aria-label')).join(' ')
    : e.matches('.dockrail-sep') ? '|' : e.getAttribute('aria-label') || '# ' + e.textContent));
  assert.deepEqual(await read('#dockbody > *'), ['# Layout', 'Size', 'Space', '# Color', 'Fill', 'Line', 'About']);
  assert.deepEqual(await read('#dockrail > *'), ['Settings Column', 'Size Space', 'Fill Line', 'About'], 'a notch each');
  const tops = await p.locator('#dockrail .notch').evaluateAll(l => l.map(e => e.getBoundingClientRect()).map(r => [r.top, r.bottom]));
  tops.slice(1).forEach(([top], i) => assert.ok(top - tops[i][1] > 2 && top - tops[i][1] < 12, 'a small gap'));
  const side = await made(`{ ${ABOUT}, ${PANELS} panelIcons: 'side', previews: [{ name: 'A', render() {} }] }`);
  assert.equal(await side.locator('.dockrail-sep').count(), 3);
  const q = await made(`{ ${ABOUT}, previews: [{ name: 'A', render() {} }] }`);
  assert.equal(await q.locator('.pg-cat, .dockrail-sep').count(), 0, 'nothing extra without them');
});

test('tabs fade only at an end with more past it, and the + is never covered', async () => {
  const p = await made(`{ ${ABOUT}, previews: [{ name: 'A', render() {} }],
    presets: { items: [{ name: 'One' }, { name: 'Two' }] } }`);
  const look = () => p.evaluate(() => {
    const t = document.querySelector('#tabs'), a = document.querySelector('.tab-add').getBoundingClientRect();
    const on = t.querySelector('[aria-selected="true"]').getBoundingClientRect(), r = t.getBoundingClientRect();
    return { left: t.hasAttribute('data-more-left'), right: t.hasAttribute('data-more-right'),
      mask: getComputedStyle(t).maskImage !== 'none',
      add: a.left >= r.right && a.right <= innerWidth, on: on.left >= r.left && on.right <= r.right };
  });
  assert.deepEqual(await look(), { left: false, right: false, mask: false, add: true, on: true });
  for (let i = 0; i < 20; i++) { await p.click('.tab-add'); await settle(p); }
  assert.deepEqual(await look(), { left: true, right: true, mask: true, add: true, on: true });
  await p.evaluate(() => { document.querySelector('#tabs').scrollLeft = 1e5; }); await settle(p);
  const end = await look();
  assert.ok(end.left && !end.right && end.add);
});

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium, open, settle, code } from '../../test/util.mjs';

let browser;
before(async () => { browser = await chromium.launch(); });
after(() => browser.close());
const PAGE = 'examples/geist-pixel/index.html';

test('the copied CSS is what the specimen wears, and the sample is not in it', async () => {
  const p = await open(browser, PAGE);
  await p.fill('[data-setting="sample"] input', 'Zebra 1/2');
  await p.locator('[data-setting="shape"]').getByText('Triangle').click();
  await p.locator('[data-setting="fractions"] input').check();
  await settle(p);
  const css = await code(p);
  assert.match(css, /"ELSH" 60/);
  assert.match(css, /diagonal-fractions/);
  assert.doesNotMatch(css, /Zebra/);
  assert.equal(await p.locator('.specimen').textContent(), 'Zebra 1/2');
  // Paste the rule onto a heading: it must compute to the same type.
  const same = await p.evaluate(css => {
    const st = document.head.appendChild(document.createElement('style'));
    st.textContent = css;
    const h = document.body.appendChild(document.createElement('h1'));
    h.className = 'heading';
    const a = getComputedStyle(h), b = getComputedStyle(document.querySelector('.specimen'));
    return ['fontFamily', 'fontWeight', 'fontSize', 'lineHeight', 'letterSpacing', 'fontVariationSettings',
      'fontVariantNumeric'].filter(k => a[k] !== b[k]);
  }, css);
  assert.deepEqual(same, []);
  assert.deepEqual(p.errors, []);
});

test('the font loads, and its shape axis changes what is drawn', async () => {
  const p = await open(browser, PAGE);
  await p.evaluate(() => document.fonts.ready);
  assert.ok(await p.evaluate(() => [...document.fonts].some(f => f.family.includes('Geist Pixel') && f.status === 'loaded')));
  const shot = () => p.locator('.specimen').screenshot();
  const a = await shot();
  await p.locator('[data-setting="shape"]').getByText('Line').click(); await settle(p);
  assert.notDeepEqual(a, await shot());
});

test('all styles come out under distinct class names', async () => {
  const p = await open(browser, PAGE);
  await p.fill('#pg-item-name', 'Body'); await settle(p);
  await p.click('#pg-snips button:text-is("All Styles")'); await settle(p);
  assert.deepEqual((await code(p)).match(/^\.[\w-]+/gm), ['.body', '.body-2', '.code']);
});

test('glyphs: search by name, character and code; filter; arrow keys', async () => {
  const p = await open(browser, PAGE);
  await p.click('[data-view="glyphs"]'); await settle(p);
  const count = () => p.locator('.glyph-grid button').count();
  assert.equal(await count(), 416);
  const name = p.locator('.glyph-name');
  for (const [q, want] of [['euro sign', 'euro sign'], ['€', 'euro sign'], ['U+20AC', 'euro sign'], ['20ac', 'euro sign']]) {
    await p.fill('#glyph-search', q);
    assert.equal(await name.textContent(), want, q);
    assert.equal(await count(), 1, q);
  }
  await p.fill('#glyph-search', 'qqqq');
  assert.equal(await p.locator('.glyph-none').isVisible(), true);
  await p.fill('#glyph-search', '');
  await p.click('.glyph-tools .seg button:text-is("Numbers")');
  await p.locator('.glyph-grid button').first().click();
  await p.keyboard.press('ArrowRight');
  assert.equal(await name.textContent(), 'digit one');
  assert.equal(await p.locator('.glyph-grid button[tabindex="0"]').count(), 1);
});

test('phone: every preview fits the width', async () => {
  const p = await open(browser, PAGE, { width: 390, height: 844 });
  for (const v of ['specimen', 'sizes', 'in-use', 'glyphs']) {
    await p.click(`#pg-views [data-view="${v}"]`); await settle(p);
    assert.ok(await p.locator('#canvas').evaluate(e => e.scrollWidth <= e.clientWidth), v);
  }
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390);
});

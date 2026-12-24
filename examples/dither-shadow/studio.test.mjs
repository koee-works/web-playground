/* Dither Shadow's page: its settings are drawn by Playground, and what they
   do to the code is still its own. */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium, open, settle } from '../../test/util.mjs';

let browser;
before(async () => { browser = await chromium.launch(); });
after(() => browser.close());
const PAGE = 'examples/dither-shadow/index.html';
const out = p => p.locator('#out').textContent();
async function studio(mode, opts) {
  const p = await open(browser, PAGE, opts);
  await p.click(`.choice[data-mode="${mode}"]`);
  await settle(p);
  return p;
}

test('every shadow setting reaches the runtime CSS', async () => {
  const p = await studio('runtime');
  await p.selectOption('#algorithm', 'halftone');
  const set = { 'Pixel size': 5, Levels: 3, Gamma: 1.5, 'Screen spacing': 9, 'Screen angle': 30,
    'Vertical offset': 21, 'Horizontal offset': -7, Blur: 44, Spread: 4, Strength: 0.5 };
  for (const [name, v] of Object.entries(set)) {
    await p.locator(`input[type=range][aria-label="${name}"]`).fill(String(v));
  }
  await settle(p);
  const css = await out(p);
  for (const line of ['pixel: 5px', 'levels: 3', 'gamma: 1.5', 'algorithm: halftone', 'screen: 9', 'angle: 30deg',
    'offset-y: 21px', 'offset-x: -7px', 'blur: 44px', 'spread: 4px', 'strength: 0.5']) {
    assert.ok(css.includes('--ds-' + line + ';'), line);
  }
  assert.deepEqual(p.errors, []);
});

test('the screen settings show only for the algorithms that use them', async () => {
  const p = await studio('runtime');
  const row = p.locator('[data-setting="screen"]');
  assert.equal(await row.isVisible(), false);
  await p.selectOption('#algorithm', 'lines'); await settle(p);
  assert.equal(await row.isVisible(), true);
});

test('color follows the theme until it is set', async () => {
  const p = await studio('runtime');
  await p.click('.sw[data-id="phosphor"]'); await settle(p);
  assert.match(await out(p), /--ds-color: #79efab/);
  await p.locator('[data-setting="color"]').getByText('custom').click();
  await p.fill('#color', '#ff0000'); await settle(p);
  assert.match(await out(p), /--ds-color: #ff0000/);
  await p.locator('[data-setting="color"]').getByText('follow theme').click(); await settle(p);
  assert.doesNotMatch(await out(p), /#ff0000/);
});

test('sliders edit the open state and leave rest alone', async () => {
  const p = await studio('baked');
  await p.locator('#states .chip', { hasText: 'hover' }).click(); await settle(p);
  const blur = p.locator('input[type=range][aria-label="Blur"]');
  await blur.fill('90'); await settle(p);
  await p.locator('#states .chip', { hasText: 'rest' }).click(); await settle(p);
  assert.equal(await blur.inputValue(), '38');
  assert.match(await out(p), /\.card:hover::before/);
});

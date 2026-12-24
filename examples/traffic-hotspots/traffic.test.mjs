import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { chromium, open, settle, code } from '../../test/util.mjs';

const read = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
vm.runInThisContext(read('lib/traffic-hotspots.js'));
const T = globalThis.TrafficHotspots;

let browser;
before(async () => { browser = await chromium.launch(); });
after(() => browser.close());
const PAGE = 'examples/traffic-hotspots/index.html';
const now = p => p.locator('.map-now').textContent();

/* ---- the library's arithmetic, on streets small enough to check by hand ---- */

const street = (name, lon, jam) => ({ name, path: [[lon, 40.75], [lon, 40.752]],
  speed: Array.from({ length: 168 }, (_, h) => h === 17 ? jam : 20) });
const tiny = {
  segments: [street('A', -73.98, 5), street('Beside A', -73.979, 6), street('Far', -73.95, 10), street('Clear', -73.93, 20)],
  calls: { types: ['Parking', 'Noise'], items: [[-73.98, 40.751, 17, 0], [-73.98, 40.751, 15, 1], [-73.98, 40.751, 5, 0], [-73.9, 40.751, 17, 0]] }
};

test('delay compares a street with its own clear speed, in percent or minutes', () => {
  const w = T.load(tiny);
  assert.equal(w.hotspots({ time: 17 })[0].delay, 0.75);                         // 20 → 5 mph
  assert.equal(w.hotspots({ time: 17, measure: 'minutes' })[0].delay, 9);        // 12 − 3 min a mile
  assert.equal(w.hotspots({ time: 16.5 })[0].speed, 12.5);                       // halfway between hours
  assert.deepEqual(w.hotspots({ time: 3 }), []);
});

test('a hotspot takes in its neighbors, and counts only the calls in reach', () => {
  const w = T.load(tiny);
  assert.deepEqual(w.hotspots({ time: 17 }).map(z => z.name), ['A', 'Far']);
  assert.deepEqual(w.streets({ time: 17 }).map(z => z.name), ['A', 'Beside A', 'Far']);
  assert.equal(w.hotspots({ time: 17, window: 1 })[0].calls.length, 1);
  assert.equal(w.hotspots({ time: 17, window: 3 })[0].calls.length, 2);
  assert.equal(w.hotspots({ time: 17, window: 3, type: 1 })[0].calls.length, 1);
});

test('the week file has whole weeks, inside Manhattan', () => {
  globalThis.window = globalThis;
  vm.runInThisContext(read('manhattan-week.js'));
  const d = globalThis.MANHATTAN_WEEK;
  for (const s of d.segments) {
    assert.equal(s.speed.length, 168, s.name);
    assert.ok(s.speed.every(v => v === null || (v > 0 && v < 90)), s.name);
    assert.ok(s.path.every(([x, y]) => x > -74.05 && x < -73.9 && y > 40.69 && y < 40.89), s.name);
  }
  assert.ok(d.calls.items.every(c => c[2] >= 0 && c[2] < 168 && d.calls.types[c[3]]));
});

/* ---- the page ---- */

test('changing the time moves the map, the list and the code', async () => {
  const p = await open(browser, PAGE);
  assert.equal(await now(p), 'Wednesday 5 PM');
  const first = await p.locator('.map-list li').first().textContent();
  await p.locator('[data-setting="hour"] select').selectOption({ label: '3 AM' }); await settle(p);
  assert.equal(await now(p), 'Wednesday 3 AM');
  assert.notEqual(await p.locator('.map-list li').first().textContent(), first);
  assert.match(await code(p), /time: 51,.*Wednesday 3 AM/);
  assert.deepEqual(p.errors, []);
});

test('it plays between the two times, loops, and rests on an hour', async () => {
  const p = await open(browser, PAGE);
  await p.locator('[data-setting="pace"] input[type=number]').fill('12'); await settle(p);
  await p.click('.map-play');
  const seen = new Set();
  for (let i = 0; i < 25; i++) { seen.add(await now(p)); await p.waitForTimeout(40); }
  assert.ok(seen.size >= 5, [...seen].join());
  assert.ok([...seen].every(t => /^Wednesday (2|3|4|5|6|7|8) PM$/.test(t)), [...seen].join());
  await p.click('.map-play'); await settle(p);
  const at = await now(p);
  const v = await p.evaluate(() => ['day', 'hour'].map(k => {
    const s = document.querySelector(`[data-setting="${k}"] select`); return s.selectedOptions[0].text; }).join(' '));
  assert.equal(v, at);
  assert.deepEqual(p.errors, []);
});

test('the timeline: click sets the time, handles set the stretch as one undo', async () => {
  const p = await open(browser, PAGE);
  const box = await p.locator('.th-plot').boundingBox();
  await p.mouse.click(box.x + box.width * 12.2 / 168, box.y + 40); await settle(p);
  assert.equal(await now(p), 'Monday 12 PM');
  await p.locator('.th-end').last().press('PageDown'); await settle(p);
  assert.match(await code(p), /to: 45,.*Tuesday 9 PM/);
  await p.locator('.map-now').click();
  await p.keyboard.press('Control+z'); await settle(p);
  assert.match(await code(p), /to: 69,/);
});

test('an animation can run over the end of the week', async () => {
  const p = await open(browser, PAGE);
  const pick = (id, label) => p.locator(`[data-setting="${id}"] select`).selectOption({ label });
  await pick('fromDay', 'Sunday'); await pick('fromHour', '10 PM'); await pick('toDay', 'Monday'); await pick('toHour', '3 AM');
  await p.locator('[data-setting="pace"] input[type=number]').fill('12'); await settle(p);
  await p.click('.map-play');
  const seen = new Set();
  for (let i = 0; i < 20; i++) { seen.add(await now(p)); await p.waitForTimeout(40); }
  assert.ok([...seen].some(t => t.startsWith('Sunday')) && [...seen].some(t => t.startsWith('Monday')), [...seen].join());
});

test('311 calls: in zones, everywhere, one kind, none', async () => {
  const p = await open(browser, PAGE);
  const calls = async () => parseInt(await p.locator('.map-key').textContent().then(t => t.match(/(\d+) calls?/)?.[1] ?? '0'));
  const show = l => p.locator('[data-setting="calls"] select').selectOption({ label: l }).then(() => settle(p));
  const zones = await calls();
  await show('Everywhere');
  const all = await calls();
  assert.ok(zones > 0 && all > zones, `${zones} ${all}`);
  await p.locator('[data-setting="type"] select').selectOption({ label: 'Illegal Parking' }); await settle(p);
  assert.ok(await calls() < all);
  await show('None');
  assert.equal(await p.locator('.map-key span:has(> .map-dot)').isVisible(), false);
});

test('a hotspot picked on the map is the street the week shows, and an hour there sets the time', async () => {
  const p = await open(browser, PAGE);
  await p.locator('.map-list li button').first().click();
  const name = await p.locator('.map-list li button').first().evaluate(b => b.children[1].textContent + ', ' + b.children[2].textContent);
  await p.click('[data-view="week"]'); await settle(p);
  assert.equal(await p.locator('.sheet h2').first().textContent(), name);
  await p.locator('.week td button').nth(24 + 8).click(); await settle(p);
  await p.click('[data-view="table"]'); await settle(p);
  assert.match(await p.locator('#preview-table h2').textContent(), /Tuesday 8 AM/);
});

test('the copied code draws the same hotspots on a bare page', async () => {
  const p = await open(browser, PAGE);
  const want = await p.locator('.map-list li strong').allTextContents();
  const text = (await code(p)).replace('map.play();', 'window.made = map;');
  const got = await p.evaluate(text => {
    document.body.innerHTML = '<div id="map" style="height:600px"></div><div id="timeline"></div>';
    new Function(text)();
    return window.made.hotspots().map(z => z.name.split(', ')[0]);
  }, text);
  assert.deepEqual(got, want);
  assert.deepEqual(p.errors, []);
});

test('heat and calls follow every theme, unless they have a color of their own', async () => {
  const p = await open(browser, PAGE);
  const got = async () => (await code(p)).match(/colors: \{(.*)\}/)[1];
  for (const id of ['paper', 'sepia', 'gameboy', 'ink', 'phosphor', 'amber']) {
    await p.click(`.sw[data-id="${id}"]`); await settle(p);
    const t = await p.evaluate(id => Playground.PAIRINGS.find(x => x.id === id), id);
    assert.match(await got(), new RegExp(`heat: '${t.ink}', call: '${t.panel}', callLine: '${t.ink}'`), id);
  }
  // The switch hands over a color that is not the theme's, and it then stays.
  await p.locator('[data-setting="heatColor"] input[type=checkbox], [data-setting="heatColor"] .seg button:last-child').first().click(); await settle(p);
  const own = (await got()).match(/heat: '(#\w+)'/)[1];
  assert.notEqual(own, '#ffb648');
  await p.click('.sw[data-id="paper"]'); await settle(p);
  assert.match(await got(), new RegExp(`heat: '${own}', call: '#fbfaf7'`));
});

test('the table sorts by any column, both ways, and keeps its order as the time changes', async () => {
  const p = await open(browser, PAGE);
  await p.click('[data-view="table"]'); await settle(p);
  const col = n => p.locator(`.rows tbody td:nth-child(${n})`).allTextContents();
  const head = name => p.locator('.rows th button', { hasText: name });
  const sorted = (l, up) => l.map(parseFloat).every((v, i, a) => !i || (up ? a[i - 1] <= v : a[i - 1] >= v));
  const arrow = () => p.locator('.rows th[aria-sort]').evaluateAll(t => t.map(x => [x.textContent, x.ariaSort].join(' ')));
  assert.deepEqual(await arrow(), ['Delay descending']);
  for (const [n, name] of [[4, 'Now, mph'], [5, 'Clear, mph'], [6, 'Calls'], [3, 'Delay']]) {
    await head(name).click();
    assert.ok(sorted(await col(n), false), name + ' down');
    await head(name).click();
    assert.ok(sorted(await col(n), true), name + ' up');
    assert.deepEqual(await arrow(), [name + ' ascending']);
  }
  // Street names go in number order: 2nd Ave before 10th Ave. The keyboard works, and keeps its place.
  await head('Street').focus();
  await p.keyboard.press('Enter');
  const names = (await col(2)).map(s => s.match(/^(\d+)/)?.[1]).filter(Boolean);
  assert.ok(sorted(names, true), names.join());
  await p.keyboard.press('Enter');
  assert.deepEqual(await arrow(), ['Street descending']);
  await p.locator('[data-setting="hour"] select').selectOption({ label: '8 AM' }); await settle(p);
  assert.deepEqual(await arrow(), ['Street descending']);
  assert.deepEqual(p.errors, []);
});

test('the table filters by street and direction, along with its sort', async () => {
  const p = await open(browser, PAGE);
  await p.click('[data-view="table"]'); await settle(p);
  const names = () => p.locator('.rows tbody td:nth-child(2)').allTextContents();
  const all = (await names()).length;
  await p.selectOption('#table-street', '42nd St');
  await p.locator('.rows th button', { hasText: 'Calls' }).click();
  let got = await names();
  assert.ok(got.length > 2 && got.every(n => n.startsWith('42nd St ')), got.join());
  assert.match(await p.locator('#preview-table .meta').textContent(), new RegExp(`^${got.length} of ${all} `));
  // 42nd St runs east and west only.
  assert.deepEqual(await p.locator('#table-way option:not(:disabled)').allTextContents(), ['All Directions', 'Eastbound', 'Westbound']);
  await p.selectOption('#table-way', 'Westbound');
  await p.locator('[data-setting="hour"] select').selectOption({ label: '8 AM' }); await settle(p);
  got = await names();
  assert.ok(got.length && got.every(n => n.startsWith('42nd St Westbound')), got.join());
  assert.equal(await p.locator('.rows th[aria-sort]').textContent(), 'Calls');
  await p.getByRole('button', { name: 'Clear Filters' }).click();
  assert.ok((await names()).length > got.length);
  assert.equal(await p.getByRole('button', { name: 'Clear Filters' }).count(), 0);
  assert.deepEqual(p.errors, []);
});

test('phone: every preview fits the width', async () => {
  const p = await open(browser, PAGE, { width: 390, height: 844 });
  for (const v of ['map', 'week', 'table']) {
    await p.click(`#pg-views [data-view="${v}"]`); await settle(p);
    assert.ok(await p.locator('#canvas').evaluate(e => e.scrollWidth <= e.clientWidth), v);
  }
});

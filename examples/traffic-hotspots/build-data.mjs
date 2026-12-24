#!/usr/bin/env node
/* Build a typical Manhattan week from NYC Open Data.
     node examples/traffic-hotspots/build-data.mjs 2026-11-30 3
   The first date is a Monday, the number how many weeks to combine. Writes
   manhattan-week.js beside this file. Needs no key and no packages.

   What comes from where:
     6a2s-2t65  E-ZPass readers: travel times between readers on local streets
     i4gi-tjb9  DOT Traffic Speeds: the FDR Drive and two crossings
     erm2-nwe9  311 service requests
     gthc-hcne  borough boundaries
     inkn-q76z  street centerlines, for the streets drawn underneath */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const [start = '2026-11-30', weeks = '3'] = process.argv.slice(2);
const HERE = path.dirname(fileURLToPath(import.meta.url));
const DAY = 86400e3, first = Date.parse(start + 'T00:00:00Z');
if (new Date(first).getUTCDay() !== 1) throw new Error(start + ' is not a Monday');
const days = Array.from({ length: weeks * 7 }, (_, i) => new Date(first + i * DAY).toISOString().slice(0, 10));
const end = new Date(first + days.length * DAY).toISOString().slice(0, 10);

async function ask(set, query) {
  for (let turn = 0; ; turn++) {
    const r = await fetch(`https://data.cityofnewyork.us/resource/${set}.json?$query=${encodeURIComponent(query)}`);
    if (r.ok) return r.json();
    if (turn === 3) throw new Error(`${set}: ${r.status} ${await r.text()}`);
    await new Promise(ok => setTimeout(ok, 2000 * 2 ** turn));
  }
}
async function each(list, n, work) {
  const out = []; let at = 0;
  await Promise.all(Array.from({ length: n }, async () => {
    while (at < list.length) { const i = at++; out[i] = await work(list[i], i); }
  }));
  return out;
}

/* Google's encoded polyline. The city's files escape each | in it with one,
   two or four backslashes depending on the day, and a line read with the wrong
   number wanders off, so each reading is checked against the city's outline. */
function decode(text) {
  for (const n of [4, 2, 1, 0]) {
    const line = read(text.replace(new RegExp(`\\\\{${n}}\\|`, 'g'), '|'));
    if (line.every((p, i) => p[0] > -74.1 && p[0] < -73.85 && p[1] > 40.68 && p[1] < 40.9 && (!i || meters(p, line[i - 1]) < 4000))) return line;
  }
  throw new Error('Unreadable line: ' + text);
}
function read(text) {
  const out = []; let i = 0, lat = 0, lon = 0;
  const next = () => {
    let shift = 0, n = 0, b;
    do { b = text.charCodeAt(i++) - 63; n |= (b & 31) << shift; shift += 5; } while (b >= 32);
    return n & 1 ? ~(n >> 1) : n >> 1;
  };
  while (i < text.length) { lat += next(); lon += next(); out.push([lon / 1e5, lat / 1e5]); }
  return out;
}
const meters = (a, b) => Math.hypot((a[0] - b[0]) * 84300, (a[1] - b[1]) * 111320);
const round = p => [+p[0].toFixed(5), +p[1].toFixed(5)];
// Drop points that sit within `tol` meters of the line between their neighbors.
function simplify(path, tol) {
  if (path.length < 3) return path;
  const [a, b] = [path[0], path.at(-1)];
  const ab = [(b[0] - a[0]) * 84300, (b[1] - a[1]) * 111320], len = ab[0] ** 2 + ab[1] ** 2;
  let worst = 0, at = 0;
  path.forEach((p, i) => {
    const ap = [(p[0] - a[0]) * 84300, (p[1] - a[1]) * 111320];
    const f = len ? Math.max(0, Math.min(1, (ap[0] * ab[0] + ap[1] * ab[1]) / len)) : 0;
    const d = Math.hypot(ap[0] - f * ab[0], ap[1] - f * ab[1]);
    if (d > worst) { worst = d; at = i; }
  });
  return worst <= tol ? [a, b] : [...simplify(path.slice(0, at + 1), tol).slice(0, -1), ...simplify(path.slice(at), tol)];
}
const median = l => { l = [...l].sort((a, b) => a - b); const m = l.length >> 1; return l.length % 2 ? l[m] : (l[m - 1] + l[m]) / 2; };

/* ---- street speeds ---- */

/* The readers report about once a minute, and write 0 when no car made the
   trip. Those rows are "nothing measured", not "nothing moving". One or two
   cars are left out too: a driver who stopped for a coffee is not a jam. */
function week(rows, speedOf) {
  const cells = Array.from({ length: 168 }, () => []);
  for (const r of rows) cells[(r.day % 7) * 24 + +r.h].push(speedOf(r));
  // The middle of the weeks, so one crash or parade does not define an hour.
  return cells.map(c => c.length ? +median(c).toFixed(1) : null);
}
/* Some pairs of readers never see a car do better than walking pace, even at
   4 AM. They are timing people who park or turn off on the way, so a pair has
   to reach 8 mph in its best hours to count as a street that traffic slows. */
function sane(speed) {
  const s = speed.filter(v => v != null).sort((a, b) => a - b);
  return s.length >= 120 && s[Math.floor((s.length - 1) * 0.9)] >= 8;
}

const readers = {};
for (const r of await ask('6a2s-2t65', `select sid,link_name,polyline,link_length_ft where borough='Manhattan'
  and median_calculation_timestamp between '${start}T17:00:00' and '${start}T17:04:00' limit 5000`)) readers[r.sid] = r;

const ez = (await each(days, 4, async (d, day) => (await ask('6a2s-2t65',
  `select sid,date_extract_hh(median_calculation_timestamp) as h,median(median_tt_sec) as tt,count(*) as polls
   where borough='Manhattan' and n_samples>=3 and median_tt_sec>0
   and median_calculation_timestamp between '${d}T00:00:00' and '${d}T23:59:59.999'
   group by sid,h limit 20000`)).filter(r => +r.polls >= 5).map(r => ({ ...r, day })))).flat();

function tidy(name) {
  const [street, way, blocks] = name.split(/\s*[-\u2013]\s+|\s+[-\u2013]\s*/).map(s => s.trim().replace(/\s+/g, ' '));
  const words = s => s.replace(/\b[a-z]/g, c => c.toUpperCase())
    .replace(/\b(\d+)(st|nd|rd|th)\b/gi, (_, n, x) => n + x.toLowerCase()).replace(/\bST\b/g, 'St')
    .replace('42th', '42nd').replace('Streeet', 'Street').replace(/ (To|At|And) /g, m => m.toLowerCase())
    .replace(/ @ /g, ' at ').replace(' Sqr.', ' Sq').replace(/(\d+) (St|Ave)\b/g, (_, n, x) =>
      n + (n % 100 > 10 && n % 100 < 14 ? 'th' : { 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th') + ' ' + x);
  const short = s => s.replace(/ \(.*?\)/g, '').replace(/\bStreet\b/g, 'St').replace(/\bAvenue\b/g, 'Ave')
    .replace('QBB UL Entrance', 'Queensboro Bridge').replace(' / ', ' and ');
  // A few names are not written as street - direction - blocks.
  return short(blocks ? `${words(street)} ${words(way)}, ${words(blocks)}` : words(name));
}
const segments = [];
for (const r of Object.values(readers)) {
  const speed = week(ez.filter(x => x.sid === r.sid), x => r.link_length_ft / 5280 / (x.tt / 3600));
  const path = decode(r.polyline);
  const off = path.reduce((m, p, i) => m + (i ? meters(p, path[i - 1]) : 0), 0) * 3.281 / r.link_length_ft;
  if (off < 0.8 || off > 1.25) console.log('check the line of', r.link_name, off.toFixed(2));
  if (!sane(speed)) console.log('left out:', tidy(r.link_name));
  else segments.push({ name: tidy(r.link_name), path, speed });
}

/* Of the DOT feed's Manhattan links, the ones that reported. Its link_points
   column is cut off at 255 characters, so the encoded line is the one to use.
   The Brooklyn Bridge ramp is left out: it repeats the BQE's readings. */
const DOT = {
  4616328: 'FDR Drive Northbound, Catherine Slip to 25th St', 4616329: 'FDR Drive Northbound, 25th St to 63rd St',
  4616332: 'FDR Drive Southbound, 63rd St to 25th St', 4616333: 'FDR Drive Southbound, 25th St to Catherine Slip',
  4620298: 'George Washington Bridge Eastbound, Lower Level to Amsterdam Ave',
  4329507: 'Lincoln Tunnel Westbound, North Tube'
};
const ids = Object.keys(DOT).map(i => `'${i}'`).join();
const lines = await ask('i4gi-tjb9', `select link_id,encoded_poly_line where link_id in(${ids})
  and data_as_of between '${start}T17:00:00' and '${start}T17:06:00'`);
const dot = (await each(days, 4, async (d, day) => (await ask('i4gi-tjb9',
  `select link_id,date_extract_hh(data_as_of) as h,avg(speed::number) as v,count(*) as polls
   where link_id in(${ids}) and status='0' and speed::number>0
   and data_as_of between '${d}T00:00:00' and '${d}T23:59:59.999' group by link_id,h`)).map(r => ({ ...r, day })))).flat();
const dotDays = new Set(dot.map(r => r.day)).size;
for (const id of Object.keys(DOT)) {
  const speed = week(dot.filter(x => x.link_id === id), x => +x.v);
  const line = lines.find(l => l.link_id === id);
  if (line && sane(speed)) segments.push({ name: DOT[id], path: decode(line.encoded_poly_line), speed });
  else console.log('left out:', DOT[id], speed.filter(v => v != null).length, 'hours');
}
for (const s of segments) s.path = simplify(s.path, 5).map(round);

/* ---- 311 ---- */

const TYPES = { 'Illegal Parking': 0, 'Blocked Driveway': 1, 'Traffic': 2, 'Traffic Signal Condition': 3,
  'Noise - Vehicle': 4, 'Abandoned Vehicle': 5, 'Derelict Vehicles': 5, 'Taxi Complaint': 6, 'For Hire Vehicle Complaint': 6 };
const types = ['Illegal Parking', 'Blocked Driveway', 'Traffic', 'Traffic Signal', 'Vehicle Noise', 'Abandoned Vehicle', 'Taxi and For-Hire'];
const calls = (await ask('erm2-nwe9', `select complaint_type,created_date,latitude,longitude where borough='MANHATTAN'
  and complaint_type in(${Object.keys(TYPES).map(t => `'${t}'`).join()}) and latitude is not null
  and created_date>='${start}' and created_date<'${end}' order by created_date limit 50000`)).map(r => {
  const at = new Date(r.created_date + 'Z');
  return [...round([+r.longitude, +r.latitude]), (at.getUTCDay() + 6) % 7 * 24 + at.getUTCHours(), TYPES[r.complaint_type]];
});

/* ---- the ground ---- */

const [shape] = await ask('gthc-hcne', "select the_geom where boroname='Manhattan'");
const area = r => Math.abs(r.reduce((s, p, i) => s + p[0] * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * p[1], 0));
const land = shape.the_geom.coordinates.map(p => p[0]).filter(r => area(r) > 4e-5)
  .map(r => simplify([...r.slice(0, r.length >> 1)], 12).concat(simplify(r.slice(r.length >> 1), 12)).map(round));

const blocks = await ask('inkn-q76z', `select the_geom,full_street_name,streetwidth where boroughcode='1' and rw_type in('1','2') limit 50000`);
const byName = {};
for (const b of blocks) if (+b.streetwidth >= 40) for (const l of b.the_geom.coordinates) (byName[b.full_street_name] ??= []).push(l);
// Join blocks that share an end, so a long avenue is one line and not eighty.
const streets = [];
for (const parts of Object.values(byName)) {
  while (parts.length) {
    let line = parts.pop();
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i], near = (a, b) => meters(a, b) < 1;
      if (near(line.at(-1), p[0])) line = line.concat(p.slice(1));
      else if (near(line.at(-1), p.at(-1))) line = line.concat([...p].reverse().slice(1));
      else if (near(line[0], p.at(-1))) line = p.concat(line.slice(1));
      else if (near(line[0], p[0])) line = [...p].reverse().concat(line.slice(1));
      else continue;
      parts.splice(i, 1); i = -1;
    }
    let len = 0;
    line.forEach((p, i) => { if (i) len += meters(p, line[i - 1]); });
    if (len > 250) streets.push(simplify(line, 10).map(round));
  }
}

const places = [['Central Park', -73.9655, 40.7825], ['Harlem', -73.9455, 40.811], ['Washington Heights', -73.9385, 40.844],
  ['Lower Manhattan', -74.0085, 40.7125], ['Greenwich Village', -74.0005, 40.7325], ['Hudson River', -74.0135, 40.7615],
  ['East River', -73.9655, 40.7375]].map(([name, ...at]) => ({ name, at }));

const data = {
  about: { from: start, to: days.at(-1), weeks: +weeks, highwayDays: dotDays },
  segments, calls: { types, items: calls }, land, lines: streets, places
};
const text = `/* A typical Manhattan week, ${start} to ${days.at(-1)}. Made by build-data.mjs from
   NYC Open Data: E-ZPass Readers, DOT Traffic Speeds, 311 Service Requests,
   Borough Boundaries and Centerline. */
window.MANHATTAN_WEEK = ${JSON.stringify(data)};
`;
fs.writeFileSync(path.join(HERE, 'manhattan-week.js'), text);
console.log(`${segments.length} segments, ${calls.length} calls, ${land.length} outlines, ${streets.length} streets, ${dotDays} highway days, ${(text.length / 1024).toFixed(0)} kB`);
for (const [k, v] of Object.entries(data)) console.log(' ', k, (JSON.stringify(v).length / 1024).toFixed(0) + ' kB');

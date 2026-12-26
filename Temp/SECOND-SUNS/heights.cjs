/*
 * SECOND SUNS 7: six worlds (deep, middling and thin air; one sun and two), the sun at ten heights, seen toward it and with one's back to it: main's sky (EVENING off), the glow as it was before this part, and as it is now.
 *   node Temp/SECOND-SUNS/heights.cjs                 the numbers, and what they must be (exit 1 if not); about a minute
 *   ... --plants                                      today's glow by day put back, and others: each must be seen red
 *   ... --shots [--only deep-one]                     the pictures, three abreast (main's, before, now), 480x270 each at two pixels a cell, into Temp/second-suns-shots
 *   ... --nights                                     pictures of the live ground by night, main's beside this one's: no moon, a moon to the right, a moon to the left
 * What it claims:
 *   OPEN     from 25 degrees up, over 30 degrees from the sun, the picture is cell for cell the one with EVENING off, both by today's code (till 2026-12-25 the other was the old commit's, ground and all, and every change of the land since then spoke in it)
 *   BLUE     at 60 degrees the open sky's mean is main's to 2 of 255 (one sun; under two, whose light is added since 2026-12-25, it is no darker than main's: `check-terrain-second-sky`)
 *   EVENLY   from 80 degrees down to 6 the glow only grows, and no degree brings a jump
 *   EVENING  from 6 degrees down: close round the sun (15 degrees) it is the evening Luke said yes to, to 18 of 255, one of its glow's fourteen tones (before 2026-12-24 all of the sky was, to 2); with one's back to the sun it is main's sky, to 2: the gold is the sun's own light, and none is thrown there
 *   DEEP     deep air's evening begins sooner than thin air's
 *   SIDES    the live ground (READ off) once its sun has set: no slope is lighter for the way it faces with no moon up; with one up those that face it are, wherever it stands
 * Heights are the sun's over level where one stands, in degrees. Two suns: a white one so high, and a red one 12 degrees lower beside it.
 */
'use strict';
const path = require('node:path');
const fs = require('node:fs');
const { Worker, isMainThread, workerData, parentPort } = require('node:worker_threads');
const T = require('./stage.cjs');
const { load, fly } = require('../terrain-readable/lib.cjs');
/** The last commit of `main` whose glow is the old one. */
const WAS = 'e6fb2f76';
const HEIGHTS = [80, 60, 40, 25, 12, 6, 2, -2, -6, -12];
const WORLDS = [['deep', 'temperate', 0.9], ['middling', 'ocean', 0.6], ['thin', 'ice', 0.35]].flatMap(([air, kind, depth]) => [1, 2].map((suns) => ({ name: `${air}-${suns === 1 ? 'one' : 'two'}`, kind, depth, suns })));
const A = 'sunair.ts';
const G = 'globe.ts';
const PLANTS = [
  ['the old glow by day', 'BLUE', [[A, 'grown(0, 0.04 + 0.26 * soft, 0.05 * soft), wide: grown(0, 0.08', '(0.04 + 0.26 * soft), wide: grown(0.08 + 0.42 * soft, 0.08']]],
  ['the day’s narrow glow far too wide', 'OPEN', [[A, 'midBy: grown((0.02 + 0.026 * soft) * day', 'midBy: grown(0.3']]],
  ['it grows in one step', 'EVENLY', [[A, 'return depth > 0 ? by(airmass(up)) / by(airmass(LOW)) : 0;', 'return up < 0.2 ? 1 : 0;']]],
  ['most at noon', 'EVENLY', [[A, 'const day = 0.85 + (0.15 *', 'const day = 1.3 - (0.45 *']]],
  ['another evening', 'EVENING', [[A, 'if (up <= LOW) return 1;', 'if (up <= LOW) return 0.8;']]],
  ['the depth of the air counts for nothing', 'DEEP', [[A, '-SOONER * depth *', '-SOONER * 0.5 *']]],
  ['starlight from the east, as it was', 'SIDES', [[G, 'east * 1.7 * (1 - honest)', 'east * 1.7']]],
  ['the moon lights no slope', 'SIDES', [[G, 'if (moonSide > 0) star +=', 'if (false) star +=']]],
];
const shots = process.argv.includes('--shots');
const [W, H] = shots ? [480, 270] : [240, 135];
const rad = Math.PI / 180;
const unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };

/** Every hour, toward the sun and with one's back to it: one stay in one place, so its ground is made ready once. */
const HOURS = HEIGHTS.flatMap((high) => [false, true].map((back) => ({ high, back })));
/** (The sky of a view at rest is made anew over four pictures.) */
const STAY = 6;
/** Its pictures over world `w`, one an hour of HOURS: its cells, which are sky, and how far from the nearest sun each is (degrees). */
function stay(L, w, on) {
  L.Air.EVENING.on = on;
  // (A second sun is given to the ground only with READ on.)
  L.FIN.READ.on = w.suns === 2;
  L.T.SKYCOVER.depth = w.depth;
  let ways = [];
  const out = [];
  const to = ({ g, t, right }, up, round) => g.map((v, i) => v * Math.sin(up * rad) + (t[i] * Math.cos(round * rad) + right[i] * Math.sin(round * rad)) * Math.cos(up * rad));
  // (Looking up a little, as one does at a sky: the land along the foot of it.)
  fly(L, { kind: w.kind, path: 'still', away: 1.006, frames: STAY * HOURS.length, W, H, user: 0.4, clouds: false, suns: (n, at) => {
    const { high, back } = HOURS[Math.max(0, Math.floor(n / STAY))];
    const round = back ? 180 : 0;
    ways = w.suns === 2 ? [to(at, high, round - 14), to(at, high - 12, round + 14)] : [to(at, high, round)];
    if (w.suns === 1) return { first: ways[0] };
    const [x, y, z] = unit(ways[1]);
    return { first: ways[0], second: { x, y, z, lit1: 1, lit2: 0.7, ink: L.E.pixel(255, 110, 70) } };
  } }, (f) => {
    if (f.n % STAY !== STAY - 1) return;
    const { GW, SN, k, cx, cy, r } = f.probe.PROBE_AT;
    const CE = f.probe.CE;
    const sky = new Uint8Array(W * H);
    const off = new Float32Array(W * H);
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
      const s = Math.floor(y / SN) * GW + Math.floor(x / SN);
      sky[y * W + x] = [s, s + 1, s + GW, s + GW + 1].every((n) => f.probe.sBiome[n] === 255 && f.probe.sHit[n] === 1) ? 1 : 0;
      const [u, v] = [((x + 0.5 - cx) / r) * k, ((y + 0.5 - cy) / r) * k];
      const d = unit([0, 1, 2].map((i) => CE[9 + i] + u * CE[3 + i] + v * CE[6 + i]));
      off[y * W + x] = Math.acos(Math.max(-1, Math.min(1, Math.max(...ways.map((s) => d[0] * s[0] + d[1] * s[1] + d[2] * s[2]))))) / rad;
    }
    out.push({ px: f.px.slice(), sky, off });
  });
  return out;
}
/** (Its pictures' size: smaller, too few cells to tell a side by.) */
const NIGHT = [480, 270];
/** The live ground by night over the first world: the sun `high` degrees up (under level), a full moon 35 up so far to the right of the way ahead, or none. */
function night(L, high, moon, on) {
  const [W, H] = NIGHT;
  L.Air.EVENING.on = on;
  L.FIN.READ.on = false;
  L.T.SKYCOVER.depth = 0.9;
  let out = null;
  let place = null;
  const to = ({ g, t, right }, up, round) => g.map((v, i) => v * Math.sin(up * rad) + (t[i] * Math.cos(round * rad) + right[i] * Math.sin(round * rad)) * Math.cos(up * rad));
  const world = fly(L, { kind: 'temperate', path: 'still', away: 1.006, frames: 1, W, H, clouds: false, suns: (n, at) => { place = at; const m = moon === null ? [] : to(at, 35, moon); return { first: to(at, high, 0), nights: moon === null ? [] : [{ x: m[0], y: m[1], z: m[2], ink: L.E.pixel(220, 225, 240), strength: 0.9 }] }; } }, (f) => {
    const { GW, SN } = f.probe.PROBE_AT;
    out = { px: f.px.slice(), q: (i) => { const s = Math.floor(Math.floor(i / W) / SN) * GW + Math.floor((i % W) / SN); return [f.probe.sQx[s], f.probe.sQy[s], f.probe.sQz[s], f.probe.sBiome[s]]; } };
    out.at = Array.from({ length: W * H }, (_, i) => out.q(i));
  });
  return { ...out, world, right: place.right, g: place.g };
}
/** How many kinds of ground there are: the coloured half begins after them. (Written out as 27 till the land brought more.) */
let KINDS = 0;
const lum = (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
/** How much lighter (percent) land is that leans toward `way` than land of the same kind that leans from it as much. */
function sideOf(L, s, way, leans) {
  const kinds = new Map();
  s.px.forEach((c, i) => {
    const [x, y, z, biome] = s.at[i];
    if (biome === 255 || biome % KINDS <= 3 || i % 2 !== 0) return;
    const key = `${x},${y},${z}`;
    if (!leans.has(key)) {
      const q = [x, y, z];
      const k = q[0] * way[0] + q[1] * way[1] + q[2] * way[2];
      const d = unit(way.map((v, n) => v - k * q[n]));
      const h = (o) => L.T.sample(s.world, ...unit(q.map((v, n) => v + d[n] * o)), 0.004, false);
      leans.set(key, (h(-0.003) - h(0.003)) / 0.006);
    }
    const lean = leans.get(key);
    if (Math.abs(lean) <= 3) return;
    if (!kinds.has(biome)) kinds.set(biome, [0, 0, 0, 0]);
    const of = kinds.get(biome);
    of[lean > 0 ? 0 : 2] += lum(c);
    of[lean > 0 ? 1 : 3] += 1;
  });
  let [sum, n] = [0, 0];
  for (const [face, faces, back, backs] of kinds.values()) { const by = Math.min(faces, backs); if (by < 20) continue; sum += by * Math.log(face / faces / (back / backs)); n += by; }
  return { more: 100 * (Math.exp(sum / Math.max(1, n)) - 1), n };
}
function nightsOf(plant) {
  const now = load({ plants: plant === null ? [] : PLANTS[plant][2] });
  KINDS = now.Biome.BIOMES;
  const [said, bad] = [[], []];
  const [east, right] = [new Map(), new Map()];
  for (const high of [-3, -6, -9, -12]) {
    const one = (moon, on) => night(now, high, moon, on);
    const [was, none, r, l] = [one(null, false), one(null, true), one(80, true), one(-80, true)];
    const e = unit([was.g[2], 0, -was.g[0]]);
    const sides = [sideOf(now, was, e, east), sideOf(now, none, e, east), sideOf(now, none, none.right, right), sideOf(now, r, r.right, right), sideOf(now, l, l.right, right)];
    said.push(`live ground, sun ${high}: slopes to the east lighter by ${sides[0].more.toFixed(0)}% on main, by ${sides[1].more.toFixed(0)}% now with no moon (to the right ${sides[2].more.toFixed(0)}%); slopes to the right by ${sides[3].more.toFixed(0)}% with a moon on the right, ${sides[4].more.toFixed(0)}% with it on the left (${Math.min(...sides.map((x) => x.n))} cells a side)`);
    if (process.argv.includes('--nights')) {
      const [W, H] = NIGHT;
      const all = new Uint32Array(W * 4 * H);
      for (let y = 0; y < H; y += 1) [was, none, r, l].forEach((s, k) => all.set(s.px.subarray(y * W, (y + 1) * W), y * W * 4 + k * W));
      const dir = path.join(T.ROOT, 'Temp', 'second-suns-shots');
      fs.mkdirSync(dir, { recursive: true });
      T.png(path.join(dir, `night${high}.png`), T.rgb(all, W * 4, H, 2), W * 8, H * 2);
    }
    // (At 3 under level it has not set over the land farther on, toward it: said, not claimed.)
    if (high > -6) continue;
    if (Math.min(...sides.map((x) => x.n)) < 60) bad.push(`SIDES: sun ${high}, too little land to tell by`);
    if (Math.abs(sides[1].more) > 12 || Math.abs(sides[2].more) > 12) bad.push(`SIDES: sun ${high}, no moon: a side is lighter by ${sides[1].more.toFixed(0)}% (east), ${sides[2].more.toFixed(0)}% (right)`);
    if (sides[3].more < sides[2].more + 12 || sides[4].more > sides[2].more - 12) bad.push(`SIDES: sun ${high}: the moon gives the slopes ${sides[3].more.toFixed(0)}% on the right, ${sides[4].more.toFixed(0)}% on the left`);
  }
  return { said, bad };
}
const mean3 = (s, pick) => { const c = [0, 0, 0]; let n = 0; s.px.forEach((p, i) => { if (!pick(i)) return; n += 1; for (let k = 0; k < 3; k += 1) c[k] += (p >>> (k * 8)) & 255; }); return n === 0 ? null : c.map((x) => x / n); };
const apart = (a, b) => (a === null || b === null ? 0 : Math.max(...a.map((x, i) => Math.abs(x - b[i]))));

function look({ w, plant }) {
  if (w === null) return nightsOf(plant);
  // (The gold's own law: without the blue overhead, which has check-terrain-overhead.)
  const now = load({ plants: [...(plant === null ? [] : PLANTS[plant][2]), ['overhead.ts', 'HIGH_AIR = { on: true', 'HIGH_AIR = { on: false']] });
  const was = load({ rev: WAS });
  const said = [];
  const bad = [];
  const fail = (claim, words) => bad.push(`${claim}: ${w.name}, ${words}`);
  const stays = [stay(was, w, false), stay(was, w, true), stay(now, w, true)];
  const off = stay(now, w, false);
  for (const [i, { high, back }] of HOURS.entries()) {
    const three = stays.map((s) => s[i]);
    const lowest = w.suns === 2 ? high - 12 : high;
    if (shots) {
      const all = new Uint32Array(W * 3 * H);
      for (let y = 0; y < H; y += 1) three.forEach((s, k) => all.set(s.px.subarray(y * W, (y + 1) * W), y * W * 3 + k * W));
      const dir = path.join(T.ROOT, 'Temp', 'second-suns-shots');
      fs.mkdirSync(dir, { recursive: true });
      T.png(path.join(dir, `h-${w.name}-${back ? 'back' : 'sun'}-${String(HEIGHTS.indexOf(high)).padStart(2, '0')}.png`), T.rgb(all, W * 3, H, 2), W * 6, H * 2);
      continue;
    }
    const sky = (s) => mean3(s, (i) => s.sky[i] === 1);
    const open = (s) => mean3(s, (i) => s.sky[i] === 1 && s.off[i] > 30);
    const [m, b, n] = three.map(sky);
    said.push(`${w.name.padEnd(12)} ${String(high).padStart(3)} up ${back ? 'back' : 'sun '}  main ${m.map((x) => x.toFixed(0)).join('/').padEnd(11)}  before ${b.map((x) => x.toFixed(0)).join('/').padEnd(11)}  now ${n.map((x) => x.toFixed(0)).join('/').padEnd(11)}  away from it ${apart(open(three[0]), open(three[2])).toFixed(1)} off main's`);
    if (lowest >= 25) {
      const others = [];
      off[i].px.forEach((c, at) => { if (off[i].off[at] > 30 && c !== three[2].px[at]) others.push(at); });
      // (Said, not claimed: how far today's picture is from the old commit's, the land included.)
      const old = three[0].px.reduce((n, c, at) => n + Number(three[0].off[at] > 30 && c !== off[i].px[at]), 0);
      if (old > 0) said.push(`${w.name} ${high} up${back ? ', back to it' : ''}: ${old} cells are not the old commit's, with EVENING off in both`);
      if (others.length > 0) fail('OPEN', `${high} up${back ? ', back to it' : ''}: ${others.length} cells over 30 degrees from the sun are not as with EVENING off: ${others.slice(0, 3).map((at) => `${at % W},${Math.floor(at / W)} ${off[i].sky[at] === 1 ? 'sky' : 'ground or its edge'} ${(off[i].px[at] & 0xffffff).toString(16)} to ${(three[2].px[at] & 0xffffff).toString(16)}`).join('; ')}`);
    }
    if (high === 60 && w.suns === 2 && open(three[2]).some((v, k) => v < open(three[0])[k] - 1)) fail('BLUE', `60 up: under two suns the open sky is darker than main's`);
    if (high === 60 && w.suns === 1 && apart(open(three[0]), open(three[2])) > 2) fail('BLUE', `60 up: the open sky is ${apart(open(three[0]), open(three[2])).toFixed(1)} of 255 off main's`);
    const close = (s) => mean3(s, (i) => s.sky[i] === 1 && s.off[i] < 15);
    if (high <= 6 && !back && apart(close(three[1]), close(three[2])) > 18) fail('EVENING', `${high} up: close round the sun ${apart(close(three[1]), close(three[2])).toFixed(1)} of 255 from the evening that was (18)`);
    if (high <= 6 && back && w.suns === 1 && apart(m, n) > 2) fail('EVENING', `${high} up, back to it: ${apart(m, n).toFixed(1)} of 255 from main's (2)`);
  }
  if (!shots && w.suns === 1) {
    // (How much light the glow adds, a degree at a time, all round it: by its own numbers, no picture.)
    const L = now;
    const sums = [];
    const close = [];
    for (let high = 80; high >= 6; high -= 1) {
      const up = [0, 1, 0];
      const sun = { x: Math.cos(high * rad), y: Math.sin(high * rad), z: 0, ink: L.E.pixel(255, 250, 240), lit: 1 };
      L.Air.airFrame({ suns: [sun], up, pole: [0, 0, 1], dip: 0, cam: [0, 0, 0, 0, 0, 1, 0, -1, 0, 1, 0, 0], camK: 0.5, depth: w.depth, dusty: false, within: 1, seed: 1, sky: L.E.pixel(90, 130, 220), dusk: L.E.pixel(230, 120, 80), white: L.E.pixel(255, 255, 255), plain: false, unseen: true });
      let [sum, n] = [0, 0];
      for (let a = 1; a < 90; a += 2) for (let o = -90; o < 90; o += 2) { const c = Math.cos(a * rad); sum += L.Air.glowAt(0, c * Math.cos(o * rad), Math.sin(a * rad), c * Math.sin(o * rad)) * c; n += c; }
      sums.push(sum / n);
      // (By day it is all close round the sun, too small a share of the sky to tell by that: 2 to 10 degrees off it.)
      if (high >= 25) { let near = 0; for (let o = 2; o <= 10; o += 1) near += L.Air.glowAt(0, Math.cos(high * rad) * Math.cos(o * rad), Math.sin(high * rad) * Math.cos(o * rad), Math.sin(o * rad)) / 9; close.push(near); }
    }
    const steps = sums.slice(1).map((x, i) => x - sums[i]);
    said.push(`${w.name.padEnd(12)} glow over the whole of its side of the sky, in hundredths, at 80 60 40 25 20 15 12 9 6: ${[80, 60, 40, 25, 20, 15, 12, 9, 6].map((h) => (100 * sums[80 - h]).toFixed(1)).join(' ')}; the largest step for a degree ${(100 * Math.max(...steps)).toFixed(1)}`);
    if (Math.min(...steps) < -1e-3) fail('EVENLY', `it shrinks by ${(-100 * Math.min(...steps)).toFixed(2)} hundredths as the sun goes down a degree`);
    if (close.some((x, i) => i > 0 && x < close[i - 1] - 1e-9)) fail('EVENLY', `round the sun it shrinks from ${close[0].toFixed(3)} at 80 up to ${close.at(-1).toFixed(3)} at 25`);
    if (Math.max(...steps) > 0.3 * (sums.at(-1) - sums[0])) fail('EVENLY', `one degree brings ${(100 * Math.max(...steps) / (sums.at(-1) - sums[0])).toFixed(0)}% of it`);
    const [thin, deep] = [0.35, 0.9].map((d) => L.Air.eveningOf(Math.sin(12 * rad), d));
    if (!(deep > thin + 0.03)) fail('DEEP', `at 12 up deep air has ${deep.toFixed(2)} of its evening, thin air ${thin.toFixed(2)}`);
  }
  return { said, bad };
}
if (!isMainThread && workerData?.heights === true) parentPort.postMessage(look(workerData));
async function main() {
  const only = process.argv.indexOf('--only');
  const worlds = WORLDS.filter((w) => only < 0 || process.argv[only + 1].split(',').includes(w.name));
  const run = async (jobs) => { const out = []; let next = 0; await Promise.all(Array.from({ length: Math.min(jobs.length, 4) }, async () => { while (next < jobs.length) { const i = next++; out[i] = await new Promise((done, bad) => new Worker(__filename, { workerData: { heights: true, ...jobs[i] }, argv: process.argv.slice(2) }).on('message', done).on('error', bad)); } })); return out; };
  if (process.argv.includes('--plants')) {
    const seen = await run(PLANTS.map(([, claim], plant) => ({ w: claim === 'SIDES' ? null : WORLDS[0], plant })));
    let missed = 0;
    PLANTS.forEach(([name, claim], i) => { const red = seen[i].bad.find((x) => x.startsWith(claim)); if (red === undefined) missed += 1; console.log(`${red === undefined ? 'NOT SEEN' : 'seen red'}: ${name}${red === undefined ? ` (${seen[i].bad.join('; ')})` : ` (${red})`}`); });
    process.exit(missed === 0 ? 0 : 1);
  }
  const all = await run([...(process.argv.includes('--nights') ? [] : worlds.map((w) => ({ w, plant: null }))), ...(shots || only >= 0 ? [] : [{ w: null, plant: null }])]);
  for (const a of all) for (const s of a.said) console.log(s);
  const bad = all.flatMap((a) => a.bad);
  for (const b of bad) console.log(`FAIL ${b}`);
  if (!shots) console.log(bad.length === 0 ? 'heights: ok' : `heights: ${bad.length} failed`);
  process.exit(bad.length === 0 ? 0 : 1);
}
module.exports = { main };
if (isMainThread && require.main === module) main();

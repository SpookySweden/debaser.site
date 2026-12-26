/*
 * NEBULAE on the page (starfieldplus/nebula/live.ts, kept.ts, helper.ts): nothing waits, nothing jumps, it changes while you watch, everyone sees the same.
 *   node Temp/check-omega-nebula-live.cjs [--plant jump|wait|own|still|frame|stale|undimmed|twice|lost|holes|double|busy|blink|slows|darker|stuck|kept|behind|passed|gaps|dropped|edited|zips]    each plant must turn it red
 * The helper is the site's own (`makeHelper`), run here by hand: so many messages answered when this says so, on a clock of ours.
 */
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { loader } = require('../SPLIT-OMEGA/same-sky.cjs');
let ROOT = path.join(__dirname, '..', '..');
const plant = process.argv.includes('--plant') ? process.argv[process.argv.indexOf('--plant') + 1] : null;
const LIVE = 'app/lib/backdrops/starfieldplus/nebula/live.ts';
const PLANTS = {
  zips: [LIVE, 'c.off = off / stood.size;', 'c.off = (off / stood.size) * (1 + 3 * (how.night ?? 0)); c.e.x *= 1 + 3 * (how.night ?? 0); c.e.y *= 1 + 3 * (how.night ?? 0); c.e.z *= 1 + 3 * (how.night ?? 0);'],
  jump: [LIVE, 'const SWAP = 0.7;', 'const SWAP = 0.0001;'],
  wait: [LIVE, "    if (v.shown === null || v.risen <= 0 || (v !== round && !v.members[0].ahead)) continue;", "    if (v !== round && v.shown === null) return false;\n    if (v.shown === null || v.risen <= 0) continue;"],
  own: [LIVE, '(Math.floor(tick / ahead) + 1) * ahead;', 'tick + ahead;'],
  still: [LIVE, 'if (want >= 1) newer(v, b);', 'pair.part = want;'],
  twice: [LIVE, 'const part = (end - least) / 256;', 'const part = 1;'],
  double: [LIVE, 'const [least, end] = v === round ? [0, 256] : leftBy(round, v.members[0].stood.name);', 'const [least, end] = [0, 256];'],
  blink: [LIVE, 'v.moved = v.of === v.shown.a ? Math.abs(out - v.out) / STALE : v.moved;', 'v.moved = Math.abs(out - v.out) / STALE;'],
  darker: ['app/lib/backdrops/starfieldplus/nebula/kept.ts', 'const page = ground & 0xffffff;', 'const page = 0;'],
  stuck: [LIVE, '(midway && !now.still && Math.abs(now.pace) > 0.02)', 'midway'],
  kept: ['app/lib/backdrops/starfieldplus/nebula/helper.ts', '(resting ? 0 : makes.size)', 'makes.size'],
  behind: [LIVE, 'now.now - v.seenAt > FORGET ? 0 : 1', '1'],
  passed: [LIVE, 'const QUICKER = 5;', 'const QUICKER = 0;'],
  // (A hole in the first, rough picture of the sky round you: one tile of its every nine is bare.)
  gaps: [LIVE, '    shot.tiles = tiles;', '    shot.tiles = rough && round ? tiles.map((t, n) => (n % 9 === 4 ? { ...t, under: new Int32Array(t.under.length), over: new Int32Array(t.over.length) } : t)) : tiles;'],
  dropped: [LIVE, '  if (!round.here && round.risen <= 0) forget(round);', '  if (round.members.length > 0 && round.members[0].off > 0.9) forget(round);'],
  edited: ['app/lib/backdrops/cyclical/nebula-hookup.ts', '!gone(sky.sb, k)', 'how[k] !== 1'],
  slows: [LIVE, 'bands > 0 ? Array', 'false ? Array'],
  busy: ['app/lib/backdrops/starfieldplus/nebula/helper.ts', 'hushed = msg.on;', ''],
  lost: ['app/lib/backdrops/starfieldplus/nebula/helper.ts', 'if (looks.size + deals.size + (resting ? 0 : makes.size) === 0) end();\n    else rest();', 'end();'],
  holes: ['app/lib/backdrops/starfieldplus/nebula/kept.ts', 'const keeps = 256 - (second >>> 24);', 'const keeps = veil === 0 ? 256 : 0;'],
  stale: [LIVE, 'return c === undefined ? 1 : Math.min(1, by(c.off) / by(shot.off));', 'return 1;'],
  undimmed: [LIVE, '  for (const d of held.dusty) {', '  for (const d of [] as Dusty[]) {'],
  frame: ['app/lib/backdrops/starfieldplus/nebula/kept.ts', 'focal: c.focal });\n  const flat = tiles[0].plane === 0;', 'focal: c.focal, Dx: 0, Dy: 0, Dz: 0 });\n  const flat = tiles[0].plane === 0;'],
};
if (plant !== null) {
  const [file, from, to] = PLANTS[plant];
  const copy = fs.mkdtempSync(path.join(os.tmpdir(), 'nebula-live-plant-'));
  fs.cpSync(path.join(ROOT, 'app', 'lib'), path.join(copy, 'app', 'lib'), { recursive: true });
  fs.cpSync(path.join(ROOT, 'Temp', 'NEBULAE', 'place.ts'), path.join(copy, 'Temp', 'NEBULAE', 'place.ts'));
  const s = fs.readFileSync(path.join(copy, file), 'utf8').replace(/\r\n/g, '\n');
  if (s.split(from).length !== 2) throw new Error('the plant finds no place: ' + plant);
  fs.writeFileSync(path.join(copy, file), s.replace(from, () => to));
  ROOT = copy;
  process.on('exit', () => fs.rmSync(copy, { recursive: true, force: true }));
}
let bad = 0;
const ok = (good, said) => { if (!good) bad += 1; console.log(`${good ? 'ok  ' : 'FAIL'} ${said}`); };
const [W, H] = [160, 90];
/** A page of its own: the site's code loaded afresh, its helper answering when `serve` is called. */
function page() {
  const L = loader(ROOT), Y = L.of('starfieldplus/nebula/live.ts'), HP = L.of('starfieldplus/nebula/helper.ts'), E = L.of('engine.ts'), LY = L.of('seeing/layers.ts');
  const p = { L, Y, HP, starts: 0, posted: 0, line: [], broken: false };
  p.worker = () => {
    p.starts += 1;
    const answers = [];
    const helper = HP.makeHelper((m) => answers.push(m), () => 0);
    const it = { onmessage: null, onerror: null, postMessage: (m) => { p.posted += 1; if (p.broken) throw new Error('gone'); p.line.push(() => { helper.take(structuredClone(m)); while (helper.more()) helper.goOn(); while (answers.length > 0) it.onmessage?.({ data: answers.shift() }); }); }, terminate() { p.line = []; } };
    return it;
  };
  HP.nebulaThread.start = p.worker;
  p.serve = (n = Infinity) => { for (let k = 0; k < n && p.line.length > 0; k += 1) p.line.shift()(); };
  const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel(120 + ((n * 97) % 136), 60 + ((n * 57) % 196), 60 + ((n * 151) % 196))]));
  const eye = LY.eyeOf('natural', palette);
  p.now = 100;
  p.camera = { x: 0, y: 20, z: -260, fx: 0, fy: 0, fz: 1, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, focal: 88 };
  p.stood = [{ name: 'a', made: '8', making: { kind: 'birth', seed: 3, along: 0.5, long: 1.5, thick: 0.5, lamps: [{ x: 0.1, y: 0.25, z: 0, heat: 0.95, power: 1 }] }, x: 0, y: 0, z: 0, size: 150, ageAt: (f) => f, changes: true, on: [true] }];
  // (Its age is the universe's own hour here: a tick is a 512th of its life.)
  p.f = 0.4;
  p.sky = {};
  Y.standNebulae(p.sky, () => ({ f: p.f, clouds: p.stood }));
  p.how = { eye, inks: 'natural', ground: E.pixel(3, 7, 5), expose: 1, still: false };
  p.px = new Uint32Array(W * H);
  p.draw = (dt = 1 / 60) => { p.now += dt; const was = p.px; p.px = new Uint32Array(W * H); p.said = Y.drawNebulae(p.sky, p.px, W, H, p.camera, { ...p.how, now: p.now }); let n = 0; for (let k = 0; k < was.length; k += 1) if (was[k] !== p.px[k]) n += 1; return n / (W * H); };
  /** Drawn, the helper answering, till nothing more is asked. */
  p.settle = () => { let most = 0; for (let k = 0; k < 900; k += 1) { most = Math.max(most, p.draw()); p.serve(); } return most; };
  p.lit = () => p.px.reduce((n, c) => n + Number(c !== 0), 0) / (W * H);
  return p;
}
const on = () => { const p = page(); p.Y.NEBULAE.on = true; return p; };
{ // Flown right into before the sky round you has come: the flat picture from outside lies behind you, and what is still left to it is bare; so that is soon over.
  // (Asked by patches of five cells, not by counting lit cells: the first picture is a rough one, and a fine one shows faint cells it has not. What it must have is the finished one's shape, with no hole.)
  const into = () => { const p = on(); p.camera = { ...p.camera, y: 0 }; p.settle(); p.camera = { ...p.camera, z: 40 }; for (let k = 0; k < 10; k += 1) p.draw(); return { p, bare: p.lit() }; };
  const patches = (px) => { const out = []; for (let y = 0; y < H; y += 5) for (let x = 0; x < W; x += 5) { let n = 0; for (let j = 0; j < 5; j += 1) for (let i = 0; i < 5; i += 1) n += Number(px[(y + j) * W + x + i] !== 0); out.push(n / 25); } return out; };
  // The first picture alone: nothing more is answered once it begins to come.
  const one = into(); let [from, answers] = [-1, 0]; for (let k = 0; k < 200; k += 1) { one.p.draw(); if (from < 0 && one.p.lit() > one.bare + 0.02) from = k; if (from < 0 && k % 10 === 0) { one.p.serve(1); answers += 1; } }
  console.log('at first', JSON.stringify(one.p.Y.SAY?.())); const first = patches(one.p.px), clear = first.filter((n) => n >= 0.3).length, two = into(); let to = -1;
  for (let k = 0; k < 200; k += 1) { two.p.draw(); if (k % 10 === 0 && answers > 0) { two.p.serve(1); answers -= 1; } const now = patches(two.p.px); if (to < 0 && first.every((n, at) => n < 0.3 || now[at] >= n * 0.6)) to = k; }
// (Asked of each patch with the eight round it: an edge may lie a little elsewhere in a rough picture, and a hole is bare all over.)
  one.p.settle(); const wide = W / 5, round = (of) => of.map((_, at) => { let [n, m] = [0, 0]; for (const p of [-1, 0, 1]) for (const q of [-1, 0, 1]) { const [x, y] = [(at % wide) + p, Math.floor(at / wide) + q]; if (x >= 0 && x < wide && y >= 0 && y < H / 5) { n += of[y * wide + x]; m += 1; } } return n / m; }), done = round(patches(one.p.px)), rough = round(first), full = done.filter((n) => n >= 0.25).length, holes = done.filter((n, at) => n >= 0.25 && rough[at] < n * 0.3).length;
  ok(one.p.Y.NEBULAE_SEEN.within === 1 && one.bare < 0.5 * one.p.lit() && clear > 40 && from >= 0 && to >= from && to - from <= 24, `past the picture from outside, the first of the sky round you is all there ${to - from} pictures after it begins to come (${clear} patches of it)`);
  const Hd = one.p.Y.SAY?.(); console.log(JSON.stringify(Hd));
  for (let y = 0; y < H / 5; y += 1) console.log(Array.from({ length: wide }, (_, x) => { const k = y * wide + x, a = first[k], q = patches(one.p.px)[k]; return q >= 0.25 && rough[k] < done[k] * 0.3 ? 'X' : q >= 0.25 ? (a >= 0.25 ? '#' : 'o') : a >= 0.25 ? 'r' : '.'; }).join(''));
  ok(full > 60 && holes === 0, `and it has the finished one's shape: ${holes} of the ${full} places that are lit when it is done are bare in it`);
}

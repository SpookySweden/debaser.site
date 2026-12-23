/**
 * THE SHELLS LAID ON IN ONE GO against the way they were (another tree's shellnear.ts): the same look, and what each costs.
 *   node Temp/SUNS-LIVES/shell-same.cjs <the other tree's folder>
 * One shell, settled, is held cell by cell; five at once are held by how bright each patch of eight cells is. And the first pictures of one that nobody saw coming: none may cost much more than the rest.
 */
const path = require('node:path');
const { load } = require('../SPARKLE/kit.cjs');
const [A, B] = [load(path.resolve(process.argv[2]), 'was').at('starfieldplus/shellnear'), load(undefined, 'now').at('starfieldplus/shellnear')];
const [w, h] = [480, 270], GROUND = 0xff241418;
const ways = (a) => ({ rx: Math.cos(a), ry: 0, rz: -Math.sin(a), ux: -0.36 * Math.sin(a), uy: 0.933, uz: -0.36 * Math.cos(a), fx: Math.sin(a) * 0.933, fy: 0.36, fz: Math.cos(a) * 0.933 });
const ms = (go) => { const t = process.hrtime.bigint(); go(); return Number(process.hrtime.bigint() - t) / 1e6; };
const middle = (list, at = 0.5) => list.slice().sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * at))];
let bad = 0;
const say = (good, what) => { if (!good) bad += 1; console.log(`${good ? 'ok  ' : 'FAIL'} ${what}`); };
const patches = (px) => { const out = []; for (let y = 0; y < h - 7; y += 8) for (let x = 0; x < w; x += 8) { let sum = 0; for (let j = 0; j < 8; j += 1) for (let i = 0; i < 8; i += 1) { const c = px[(y + j) * w + x + i]; sum += (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255); } out.push(sum / 192); } return out; };
const KINDS = { ring: 0, lobes: 1, torn: 2, late: 3 };
for (const kind of Object.keys(KINDS)) {
  const form = { seed: 77 + KINDS[kind], kind, axis: [0.3, 0.9, 0.316], waist: kind === 'lobes' ? 1 : kind === 'ring' ? 0.3 : 0, uneven: kind === 'torn' ? 0.8 : 0.25 };
  const hot = kind === 'torn' ? 0.3 : 0;
  const outs = [[100, 0.95, 0.5, 0.9], [84, 0.8, 0.42, 0.5], [70, 0.7, 0.34, 0.5], [55, 0.6, 0.26, 0.45], [40, 0.5, 0.16, 0.4]].map(([wide, lit, age, much]) => ({ wide, lit, age, much }));
  const was = (many, a) => { const px = new Uint32Array(w * h).fill(GROUND); A.shellsMayBeMade(); outs.slice(0, many).forEach((o, n) => A.drawShell(px, w, h, 240.3, 135.2, o.wide, 1, n, form, o, o.much, ways(a), GROUND, hot)); return px; };
  const id = 5 + KINDS[kind];
  const now = (many, a) => { const px = new Uint32Array(w * h).fill(GROUND); B.shellsMayBeMade(); B.drawShells(px, w, h, 240.3, 135.2, 1, id, id, form, outs.slice(0, many), ways(a), GROUND, hot, false); return px; };
  const first = Array.from({ length: 6 }, () => ms(() => now(5, 0.4)));
  const seen = patches(now(5, 0.4)); // (as it is after a handful of pictures: coarse still)
  for (let k = 0; k < 140; k += 1) now(5, 0.4);
  for (let k = 0; k < 40; k += 1) was(5, 0.4);
  const full = patches(was(5, 0.4)), mine = patches(now(5, 0.4));
  const off = (p, q) => p.map((v, i) => Math.abs(v - q[i])), light = Math.max(...full) - 24;
  say(middle(off(full, mine), 0.99) < 0.13 * light && middle(off(full, mine), 1) < 0.2 * light, `${kind}: five at once look as they did (a patch of 8 cells differs by ${middle(off(full, mine), 0.5).toFixed(1)} in the middle, ${middle(off(full, mine), 0.99).toFixed(1)} in one of a hundred, ${middle(off(full, mine), 1).toFixed(1)} at most, of ${light.toFixed(0)})`);
  say(middle(off(full, seen), 0.95) < 0.25 * light, `${kind}: and the coarse one is already like it (one patch in twenty by ${middle(off(full, seen), 0.95).toFixed(1)})`);
  for (let k = 0; k < 140; k += 1) now(1, 0.4);
  const [p, q] = [was(1, 0.4), now(1, 0.4)], one = off(patches(p), patches(q));
  let same = 0; for (let i = 0; i < p.length; i += 1) if (p[i] === q[i]) same += 1;
  say(middle(one, 0.99) < 0.05 * light, `${kind}: one alone is the one it was (${((100 * same) / p.length).toFixed(1)}% of the cells the very same, a patch ${middle(one, 0.99).toFixed(1)} off in one of a hundred)`);
  const clock = (draw, many, turn) => { const t = Array.from({ length: 160 }, (_, k) => ms(() => draw(many, turn ? 0.4 + k * 0.004 : 0.4))).slice(40); return `${middle(t).toFixed(1)} (one in twenty ${middle(t, 0.95).toFixed(1)})`; };
  // (Running out as they do, so that all of it is truly made again.)
  const run = (draw, many, turn) => { let k = 0; const keep = outs.map((o) => ({ ...o })); const t = clock((m, a) => { k += 1; outs.forEach((o, i) => Object.assign(o, { wide: keep[i].wide * (1 + 0.0004 * k * (1 + 0.2 * i)), lit: Math.min(1, keep[i].lit + 0.0006 * k) })); draw(m, a); }, many, turn); outs.forEach((o, i) => Object.assign(o, keep[i])); return t; };
  console.log(`     ${kind}, five shells, ms: first pictures ${first.map((t) => t.toFixed(1)).join(' ')}; standing ${run(now, 5, false)}, was ${run(was, 5, false)}; going round ${run(now, 5, true)}, was ${run(was, 5, true)}`);
}
process.exitCode = bad ? 1 : 0;

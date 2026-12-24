/*
 * SECOND SUNS 5: the ground as the packer made it, against the ground as it is written: the same evenings drawn by both, to the bit. A green build says nothing of what the packer did to the numbers
 * (docs/lanes/second-suns/FEEDBACK-4.md, "a second trap").
 *   node Temp/SECOND-SUNS/packed.cjs <a built copy of the site, READ on in its finish.ts> [ocean or temperate: one of them alone]
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { load, fly } = require('../terrain-readable/lib.cjs');
const dir = path.join(process.argv[2], '.next', 'static', 'chunks');
const file = fs.readdirSync(dir).filter((f) => f.endsWith('.js')).map((f) => path.join(dir, f)).find((f) => { const t = fs.readFileSync(f, 'utf8'); return t.includes('.42') && /\.whole\b/.test(t) && t.includes('riversAtOnce'); });
if (file === undefined) throw new Error('no chunk with the ground in it');
let text = fs.readFileSync(file, 'utf8');
// (`terrainDraw` by its own shape: six things in, and `whole` asked first.)
const made = /function ([\w$]+)\(([\w$]+),[\w$]+,[\w$]+,[\w$]+,[\w$]+,[\w$]+\)\{if\(!0!==\2\.whole/.exec(text);
if (made === null) throw new Error('terrainDraw is not to be found in the chunk');
text = text.slice(0, made.index) + `globalThis.PACKED_DRAW=${made[1]};` + text.slice(made.index);
// (The packer's own registry, as much of it as this needs: every chunk's modules by their numbers, each made when it is first asked for.)
const factories = new Map();
globalThis.TURBOPACK = { push: (list) => { let ids = []; for (const x of list.slice(1)) { if (typeof x === 'function') { for (const id of ids) factories.set(id, x); ids = []; } else ids.push(x); } } };
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.js'))) {
  const at = path.join(dir, f);
  // eslint-disable-next-line no-eval
  try { (0, eval)(at === file ? text : fs.readFileSync(at, 'utf8')); } catch { /* the page's own starting code */ }
}
const made2 = new Map();
const asked = [];
// (What only a page has, windows and React: nothing the ground draws with. Named at the end.)
const nothing = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : nothing), apply: () => nothing, construct: () => nothing });
function need(id) {
  if (made2.has(id)) return made2.get(id);
  const out = {};
  made2.set(id, out);
  const factory = factories.get(id);
  if (factory === undefined) { asked.push(id); made2.set(id, nothing); return nothing; }
  const say = (names, other) => {
    const to = other === undefined ? out : (made2.get(other) ?? made2.set(other, {}).get(other));
    for (let n = 0; n < names.length;) {
      const name = names[n++];
      if (typeof names[n] === 'number') { n += 1; const v = names[n++]; Object.defineProperty(to, name, { value: v, configurable: true, enumerable: true }); } else Object.defineProperty(to, name, { get: names[n++], configurable: true, enumerable: true });
      if (typeof names[n] === 'function') n += 1;
    }
  };
  // (An old-style module hands out one thing: that is its `default` too.)
  const old = { exports: out };
  const e = new Proxy({ i: need, r: need, s: say, m: old, e: out, g: globalThis }, { get: (t, k) => t[k] ?? nothing });
  try { factory(e, old, out); } catch (error) { asked.push(`${id}: ${String(error.message).slice(0, 60)}`); }
  if (old.exports !== out || (Object.keys(out).length > 0 && !('default' in out) && String(factory).includes('exports'))) { const it = old.exports; made2.set(id, { ...it, default: it }); }
  return made2.get(id);
}
for (const [id, f] of factories) if (String(f).includes('PACKED_DRAW')) { need(id); break; }
if (globalThis.PACKED_DRAW === undefined) throw new Error(`the packed ground was never made: ${asked.slice(0, 5).join(' | ')}`);
console.log(`stood in for: ${asked.join(' | ') || 'nothing'}`);
const [own, packed] = [load(), load()];
let used = 0;
const draw = globalThis.PACKED_DRAW;
packed.T = { ...packed.T, terrainDraw: (...a) => { used += 1; return draw(...a); } };
let bad = 0;
const way = ({ g, t, right }, high, round) => { const a = (round * Math.PI) / 180; return g.map((v, i) => v * high + (t[i] * Math.cos(a) + right[i] * Math.sin(a)) * Math.sqrt(1 - high * high)); };
const kinds = process.argv[3] === undefined ? ['ocean', 'temperate'] : [process.argv[3]];
for (const kind of kinds) for (const high of [0.6, 0.25, 0.1, -0.03, -0.3]) {
  const [a, b] = [own, packed].map((L) => { let px = null; fly(L, { kind, path: 'still', away: 1.006, frames: 3, W: 320, H: 180, clouds: true, suns: (n, q) => { const [x, y, z] = way(q, high - 0.04, 30); const m = way(q, 0.4, 70); return { first: way(q, high, -10), second: { x, y, z, lit1: 1, lit2: 0.6, ink: 0xff3c78ff }, nights: [{ x: m[0], y: m[1], z: m[2], ink: 0xfff0c3aa, strength: 0.7 }] }; } }, (f) => { px = f.px.slice(); }); return px; });
  let [off, most] = [0, 0];
  a.forEach((c, i) => { if (c === b[i]) return; off += 1; for (const k of [0, 8, 16]) most = Math.max(most, Math.abs(((c >>> k) & 255) - ((b[i] >>> k) & 255))); });
  bad += off;
  console.log(`${off === 0 ? 'ok  ' : 'FAIL'} ${kind}, the sun ${high} up: ${off} of ${a.length} cells differ (by ${most} at most)`);
}
console.log(used > 0 && bad === 0 ? `packed: the same to the bit, ${used} pictures by the packed code` : `packed: ${bad} cells differ (${used} pictures)`);
process.exit(used > 0 && bad === 0 ? 0 : 1);

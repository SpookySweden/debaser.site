/*
 * SAME FOR ALL 3: what all pieces of one set cost together (the field's and the threads'), in ms, and how they lie: the drawing AT REST, 600 x 323, as `Temp/shipper/same-time.cjs` has it.
 *   node Temp/same-for-all/set-cost.cjs <folder of the code> <name> [minutes of the cycle] [sets]
 */
'use strict';
const path = require('node:path');
const kit = require('../no-hitch/kit.cjs');
const [root, name, minutes = '60', sets = '3'] = process.argv.slice(2);
const D = 'cyclical/darkmatter.ts';
const G = (globalThis.SETCOST = { kind: 'threads', list: [], picture: 0 });
// (Before SAME FOR ALL 3 and since: where a piece is made.)
const text = require('node:fs').readFileSync(path.join(path.resolve(root), 'app/lib/backdrops', D), 'utf8');
const plants = [
  [D, text.includes('if (!piece(kept.making, kept)') ? 'if (!piece(kept.making' : 'if (!piece(kept.making)', text.includes('if (!piece(kept.making, kept)') ? "if (!piece(((globalThis as any).SETCOST.kind = 'field', kept.making)" : "if (!piece(((globalThis as any).SETCOST.kind = 'field', kept.making))"],
  text.includes('const { done, value } = making.next();') ? [D, '  const { done, value } = making.next();', "  const S = (globalThis as any).SETCOST, t0 = performance.now(), { done, value } = making.next();\n  S.list.push({ kind: S.kind, ms: performance.now() - t0, picture: S.picture, done: done === true });\n  S.kind = 'threads';"]
    : [D, '  return making.next().done === true;', "  const S = (globalThis as any).SETCOST, t0 = performance.now(), done = making.next().done === true;\n  S.list.push({ kind: S.kind, ms: performance.now() - t0, picture: S.picture, done });\n  S.kind = 'threads';\n  return done;"],
];
const at = 32;
const me = kit.side(path.resolve(root), { meet: true, f: at / 60, w: 600, h: 323, plants });
me.v.minutes = Number(minutes);
me.now = Date.UTC(2026, 11, 5) + (414 + at / 60) * Number(minutes) * 60_000;
const each = Math.round((Number(minutes) * 3600) / 400);
const all = [];
const take = (n) => { for (let k = 0; k < n; k += 1) { G.picture += 1; all.push(me.picture()); } };
take(420 + each);
const from = G.picture;
G.list.length = 0;
take(each * Number(sets));
const sum = (list) => list.reduce((a, b) => a + b, 0);
const q = (list, p) => { const s = [...list].sort((a, b) => a - b); return s.length === 0 ? 0 : s[Math.min(s.length - 1, Math.floor(s.length * p))]; };
const of = (kind) => G.list.filter((one) => one.kind === kind);
const said = (kind) => { const l = of(kind); return `${kind} ${(sum(l.map((o) => o.ms)) / sets).toFixed(1)} ms in ${(l.length / sets).toFixed(0)} pieces (middle ${q(l.map((o) => o.ms), 0.5).toFixed(2)}, most ${q(l.map((o) => o.ms), 1).toFixed(1)})`; };
const working = new Set(G.list.map((one) => one.picture));
const rest = all.slice(from);
const [withWork, without] = [rest.filter((_, k) => working.has(from + k + 1)), rest.filter((_, k) => !working.has(from + k + 1))];
console.log(`SET ${name} ${minutes}min | a set, all of it: ${(sum(G.list.map((o) => o.ms)) / sets).toFixed(1)} ms | ${said('field')} | ${said('threads')} | in ${(working.size / sets).toFixed(0)} of ${each} pictures | a picture: middle ${q(rest, 0.5).toFixed(2)} 95th ${q(rest, 0.95).toFixed(2)}; with work ${q(withWork, 0.5).toFixed(2)}, without ${q(without, 0.5).toFixed(2)}`);

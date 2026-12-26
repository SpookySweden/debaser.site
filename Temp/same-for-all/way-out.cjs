/*
 * SAME FOR ALL 3: the way OUT of a galaxy onto the map, as `Temp/shipper/same-time.cjs` rolls it, 600 x 323: what a picture takes, and how much of it is the making of the web's fields and threads.
 *   node Temp/same-for-all/way-out.cjs <folder of the code> <name> [minutes of the cycle]
 */
'use strict';
const path = require('node:path');
const fs = require('node:fs');
const kit = require('../no-hitch/kit.cjs');
const [root, name, minutes = '10'] = process.argv.slice(2);
const D = 'cyclical/darkmatter.ts';
const S = (globalThis.WAYOUT = { ms: 0, sets: 0 });
const text = fs.readFileSync(path.join(root, 'app/lib/backdrops', D), 'utf8');
// (Every place a maker is moved on by a piece, and those that make one whole: whatever this side has of them.)
const timed = (from, call) => [D, from, from.replace(call, `((globalThis as any).WAYOUT.of(() => ${call}))`)];
S.of = (fn) => { const t = performance.now(); const r = fn(); S.ms += performance.now() - t; if (r.done === true) S.sets += 1; return r; };
const plants = [['  return making.next().done === true;', 'making.next()'], ['  const { done, value } = making.next();', 'making.next()'],   ['    if (kept.making.next().done === true) {', 'kept.making.next()'], ['      if (own.making.next().done === true) {', 'own.making.next()']].filter(([from]) => text.split(from).length === 2).map(([from, call]) => timed(from, call));
const at = 32;
const me = kit.side(path.resolve(root), { meet: true, f: at / 60, w: 600, h: 323, plants });
me.v.minutes = Number(minutes);
me.now = Date.UTC(2026, 11, 5) + (414 + at / 60) * Number(minutes) * 60_000;
const take = (n, each = () => {}) => Array.from({ length: n }, (_, k) => { each(k); S.ms = S.sets = 0; const ms = me.picture(); return { ms, web: S.ms, sets: S.sets }; });
take(1320);
me.point(me.env.w / 2, me.env.h / 2);
take(420, (k) => { if (k % 7 === 0) me.act('wheel-in'); });
const out = take(420, (k) => { if (k % 6 === 0) me.act('wheel-out'); });
const sum = (list) => list.reduce((a, b) => a + b, 0);
const q = (list, p) => [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * p))].toFixed(1);
const all = out.map((o) => o.ms);
console.log(`OUT ${name} ${minutes}min (${plants.length} places) | mean ${(sum(all) / 420).toFixed(2)} middle ${q(all, 0.5)} 95th ${q(all, 0.95)} most ${q(all, 1)} over 20: ${all.filter((ms) => ms > 20).length} | web ${sum(out.map((o) => o.web)).toFixed(0)} ms, ${sum(out.map((o) => o.sets))} fields and sets done`);
console.log(`   by half seconds, web's ms: ${Array.from({ length: 14 }, (_, k) => sum(out.slice(k * 30, k * 30 + 30).map((o) => o.web)).toFixed(0)).join(' ')}\n   and all: ${Array.from({ length: 14 }, (_, k) => sum(out.slice(k * 30, k * 30 + 30).map((o) => o.ms)).toFixed(0)).join(' ')}`);

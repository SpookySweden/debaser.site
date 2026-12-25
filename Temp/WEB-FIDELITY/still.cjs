/* One depth at rest. node --max-old-space-size=9000 Temp/WEB-FIDELITY/still.cjs <out> --deep 3 [--finest 256] [--mesh 256,128,128] [--which 0] [--half 0.167] [--set more=1.8] [--turns 0,30] */
'use strict';
const F = require('./kit.cjs'), { Z, L, C, opt } = F, fs = require('node:fs'), out = process.argv[2], deep = Number(opt('deep', 3)), n = 456, minute = 27; fs.mkdirSync(out, { recursive: true });
for (const [k, v] of String(opt('set', '')).split(',').filter(Boolean).map((s) => s.split('='))) { if (k in L.TILE) L.TILE[k] = Number(v); else Z.FALL[k] = Number(v); }
const t0 = Date.now(), say = (s) => console.log(`${((Date.now() - t0) / 1000).toFixed(1)} s  ${s}`), room = Z.newRoom(), law = F.lawFor(n, room), top = C.movesAt(minute), tag = opt('tag', String(deep)), which = Number(opt('which', 0));
const Dl = (k) => (k ** 3 * L.strengthOf(k)) / 2 / Math.PI ** 2 * (law.amp * top) ** 2; say(`ripples by waves a map: ${[10, 25, 50, 100, 200, 500, 1000, 4000, 16000].map((v) => `${v}: ${Math.sqrt(Dl(2 * Math.PI * v)).toFixed(1)}`).join('  ')}`);
const its0 = Z.FALL.tame, last0 = Number(opt('last', its0));
// The way there, coarse: every run even, each its own place.
let run = F.keptWhole(law, top, 256, n), wide = 1, place = opt('place', '') ? opt('place', '').split(':').map(Number) : F.rope(run, [0.5, 0.25, 0], 0.2, 0.012, which).place;
for (let k = 2; k < deep; k += 1) { wide /= 4; run = F.keep(['up', k, which, place, wide], () => Z.nearer(law, run, place, 0.75 * wide, top, 1.5e6, [128, 128, 128], true)); place = F.rope(run, place, 0.2 * wide, wide * 0.022, 0).place; say(`${k}: ${run.count} dots, one in ${(1 / run.d).toFixed(0)}`); }
if (deep > 1) wide /= 4;
const view = opt('view', '') ? opt('view', '').split(':').map(Number) : place, slab = opt('slab', '0.6,0.37,0.18').split(',').map((v) => Number(v) * wide), dim = opt('mesh', '256,128,128').split(',').map(Number);
const deal = F.dealt(run, view, { wide, far: Number(opt('far', 0.75)) * wide, slab, finest: Number(opt('finest', 256)), power: Number(opt('power', 0.333)), plain: opt('plain', '') === '1' });
say(`${deal.split.map((p) => `${p.n} x ${p.r}^3 (${p.sure})`).join(', ')}: ${(deal.split.reduce((s, p) => s + p.n * p.r ** 3, 0) / 1e6).toFixed(1)} million dots`);
globalThis.SAY = wide;
Z.FALL.tame = last0;
const key = ["still 4", opt("of", 16), opt("but", 0.03), opt("big", "") + opt('try', ''), deep, which, view, slab, dim, opt("finest", 256), opt("power", 0.333), opt("far", 0.75), opt("plain", "")];
const it = F.keep(key, () => { const v = Z.fall(law, { ...deal, held: { but: Number(opt('but', 0.03)), of: Number(opt('of', 16)), dim }, dim: opt('big', '256,128,128').split(',').map(Number) }, run, top, true); v.low = [v.low.at(-1)].map((l) => ({ ...l, at: null })); return v; }); say(`gathered in ${(it.ms / 1000).toFixed(0)} s; its mesh ${(wide / it.fine).toFixed(0)} to a width; ${(room.most() / 1e6).toFixed(0)} MB`);
{ let bad = 0; for (const v of it.dots) if (v !== v) bad += 1; if (bad) say(`${bad} of ${it.dots.length} numbers are none`); }
const pic = { wide, place: view, half: Number(opt('half', 0.167)), sharp: Number(opt('sharp', 1.2)) };
for (const turn of opt('turns', '0').split(',').map(Number)) { const m = F.woven(room, it, { ...pic, turn: (turn * Math.PI) / 180 }); const r = F.inked(m, `${out}/${tag}-${turn}.png`, {}); say(`${turn}: ${((m.drawn >>> 0) / 1e6).toFixed(1)} million samples; ${r.says}`); }
console.log(`place ${view.map((v) => v.toFixed(6)).join(':')}`);

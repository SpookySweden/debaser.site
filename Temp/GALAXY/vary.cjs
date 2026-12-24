/*
 * ONE LAW FOR HOW MISTY A GALAXY IS. The glow between stars is starlight thrown back by dust, and dust is what dead suns left in the gas: none in a newborn, most when about a third of the gas is left, gone with the last of it
 * (the closed box: dust = gas x ln(1/gas)). A crowd strips gas and dust by its pressure (how thick x speed squared, so the count squared: only the knots do it); a dwarf is too light to hold its ash; a giant's gas is too hot for dust. The mist is the share of light that meets dust: 1 - e^(-THICK x dust).
 * What isn't mist is stars, each a dot: the light is the same, only gathered. Gas left: `fate.ts`; crowd: `surroundings.ts`.
 *   node Temp/GALAXY/vary.cjs <out> [count | draw]
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { png, lib } = require('../THE-VIEW/load.cjs'), { read } = require('./gas.cjs'), { who, cycleOf } = require('./who.cjs'), { see, VIEWS } = require('./light.cjs'), { paint, LOOKS } = require('./looks.cjs');
const F = lib('cyclical/fate.ts'), U = lib('cyclical/surroundings.ts'), P = lib('cyclical/places.ts'), R = lib('cyclical/rails.ts'), KIND = { spiral: 1, dwarf: 0.35, giant: 0.08 }, STRIP = 0.8, THICK = 3, dustOf = (gas) => (gas > 0 && gas < 1 ? -Math.E * gas * Math.log(gas) : 0);
const kept = new Map(), MOST = Math.max(...Array.from({ length: 200 }, (_, k) => F.burnAt(k / 50)));
function lawOf(n, patch, minute) { const c = cycleOf(n), f = minute / 60; if (!kept.has(n)) { const m = c.matter, at = new Int32Array(18050).fill(-1); for (let i = 0; i < m.n; i += 1) { const p = R.patchAt(m.qx[i], m.qy[i]); if (at[p] < 0) at[p] = i; } kept.set(n, at); } const dot = kept.get(n)[patch], kind = P.KIND_IDS[P.placesOf(c).kind[patch]]; if (dot < 0) return null; const x = (f - c.ignite[dot]) / Math.max(1e-6, c.tau[dot]); if (!(x > 0) || c.swallow[dot] <= f) return null; const s = U.surroundingsOf(c, f, patch), crowd = Math.min(1, s.count / U.SURROUND.full) ** 2, held = 1 - STRIP * crowd, gas = F.gasAt(x) * held, own = KIND[kind] * dustOf(F.gasAt(x)), dust = own * held; return { kind, gas, dust, own, crowd, x, mist: 1 - Math.exp(-THICK * dust), burn: F.burnAt(x) / MOST, age: F.ageOf(x) }; }
module.exports = { lawOf };
if (require.main !== module) return;
const [, , out, what = 'draw'] = process.argv; fs.mkdirSync(out, { recursive: true });
if (what === 'count') {
  const part = (v, a) => `${Math.round((100 * v) / Math.max(1, a))}`.padStart(3), mid = (a) => a.sort((p, q) => p - q)[a.length >> 1] ?? 0, LAWS = [['the law', (l) => l.mist], ['half as thick', (l) => 1 - Math.exp(-1.5 * l.dust)], ['twice as thick', (l) => 1 - Math.exp(-6 * l.dust)], ['no stripping', (l) => 1 - Math.exp(-3 * l.own)]];
  for (const n of [456, 460]) { const sum = {}; for (let minute = 12; minute <= 57; minute += 3) { const by = {}; for (let p = n % 3; p < 18050; p += 3) { const l = lawOf(n, p, minute); if (l) { (by[l.kind] ??= []).push(l); (by.all ??= []).push(l); } }
    for (const [kind, list] of Object.entries(by)) { console.log(`${n} minute ${minute} ${kind.padEnd(6)} ${String(list.length * 3).padStart(6)} lit, gas ${mid(list.map((l) => l.gas)).toFixed(2)} crowd ${mid(list.map((l) => l.crowd)).toFixed(2)} | ${LAWS.map(([name, f]) => { const c = [0, 0, 0]; for (const l of list) { const m = f(l), k = m < 0.35 ? 0 : m < 0.8 ? 1 : 2; c[k] += 1; const s = ((sum[kind] ??= {})[name] ??= [0, 0, 0]); s[k] += 1; } return `${name} ${c.map((v) => part(v, list.length)).join('/')}`; }).join(' | ')}`); } }
    for (const [kind, o] of Object.entries(sum)) console.log(`${n} WHOLE HOUR ${kind.padEnd(6)} ${Object.entries(o).map(([k, c]) => `${k} ${c.map((v) => part(v, c[0] + c[1] + c[2])).join('/')}`).join(' | ')}`); }
} else {
  const LIST = [['giant', 54, 38], ['e', 5979, 38], ['b', 5978, 33], ['q', 4261, 38], ['c', 5977, 27], ['d', 6032, 22.5], ['f', 5989, 23], ['A', 5974, 20.5]], done = [];
  for (const [name, patch, minute] of LIST) {
    const l = lawOf(456, patch, minute); if (!l) { console.log(`${patch}: dark at ${minute}`); continue; } const g = who(456, patch), m = read(path.join(__dirname, 'maps', `${name}.maps.gz`)), built = g.built(), s = see(g, m, { w: 384, h: 216, fine: 2, one: g.kind === 'spiral', dust: g.kind === 'giant' ? 0 : g.kind === 'dwarf' ? 0.5 : 1, view: VIEWS.whole({}) }), M = l.mist, by = (k, v) => { for (let i = 0; i < s[k].length; i += 1) s[k][i] *= v; };
    by('tau', Math.min(1, l.dust)); by('gas', Math.min(1, l.gas * 1.6)); for (const k of ['blue', 'blueRaw', 'spark', 'sparkRaw']) by(k, Math.sqrt(l.burn) * Math.max(M, 0.4 * l.burn)); if (g.kind === 'spiral') for (const k of ['old', 'oldRaw', 'mid']) by(k, M); else if (g.kind === 'dwarf') for (const k of ['old', 'oldRaw', 'mid']) by(k, M * 0.8);
    if (g.kind === 'spiral') for (const k of ['bulge']) by(k, 0.35 + 0.65 * M);
    const look = { ...LOOKS.hearth, grains: Math.round(700 + 8800 * (1 - M)), bold: M < 0.6, suns: 0.8 }, file = `v-${patch}`; png(`${out}/${file}.png`, paint(g, m, s, 'hearth', built, { look, age: Math.min(0.95, l.age) }), 384, 216, 1, 0); done.push({ file, kind: g.kind, minute, gas: l.gas, dust: l.dust, mist: M, crowd: l.crowd, age: l.age }); console.log(`(grains today ${built.portrait.grains.n}) ${patch} ${g.kind} at ${minute}: gas ${l.gas.toFixed(2)}, dust ${l.dust.toFixed(2)}, crowd ${l.crowd.toFixed(2)}, mist ${M.toFixed(2)}, age ${l.age.toFixed(2)}`);
  }
  fs.writeFileSync(`${out}/list.json`, JSON.stringify(done));
}

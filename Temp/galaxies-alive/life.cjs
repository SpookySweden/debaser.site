/*
 * GALAXIES THAT LIVE, one spiral's disc alone, large: how HEARTH dresses it at each step of its life, by its own young gas, beside the sheet it is to look like. No map, no camera: the maps themselves.
 * Run: node Temp/galaxies-alive/life.cjs <out folder> [--seed 7] [--dealt: the lumps it has till its gas has run]
 */
'use strict';
const path = require('node:path'), fs = require('node:fs'), { loader } = require('../no-hitch/kit.cjs'), { png } = require('../hearth/kit.cjs');
const ROOT = path.join(__dirname, '..', '..'), argv = process.argv.slice(2), opt = (n, or) => { const i = argv.indexOf(n); return i < 0 ? or : argv[i + 1]; };
const out = argv[0], seed = Number(opt('--seed', 7)), L = loader(ROOT), E = L('engine.ts'), H = L('starfieldplus/hearth.ts'), G = L('cyclical/hearth-gas.ts'), M = L('cyclical/form-map.ts'), F = L('cyclical/form.ts'), K = L('cyclical/form-look.ts'), D = L('cyclical/fate.ts');
const css = fs.readFileSync(path.join(ROOT, 'app/theme/tokens.css'), 'utf8'), dye = (n) => E.pixelFromHex(new RegExp(`--dye-${n}:\\s*(#[0-9a-fA-F]{6})`).exec(css)[1]);
const whole = (it) => { const t = Date.now(); let s, longest = 0; do { const a = performance.now(); s = it.next(); longest = Math.max(longest, performance.now() - a); } while (!s.done); return { value: s.value, ms: Date.now() - t, longest }; };
const grown = whole(G.gasSteps(seed)), young = whole(G.youngSteps(seed));
console.log(`seed ${seed}: grown gas ${grown.ms} ms, young gas ${young.ms} ms (longest piece ${young.longest.toFixed(1)} ms), ${young.value.length} maps`);
const [w, h] = [480, 270], tau = 0.08, ask = [0.05, 0.25, 0.45, 0.65, 0.9, 1.6, 3.2, 5];
for (const [n, x] of ask.entries()) {
  const form = F.formInto(K.newForm(), { kind: 'spiral', patch: 1, ignite: 0.3, tau, meetings: [], kindOf: () => 'spiral' }, 0.3 + x * tau), age = D.ageOf(x), gas = D.gasAt(x);
  const sheet = new Float32Array(H.SIDE * H.SIDE * H.MAPS); M.formRows(grown.value, H.SIDE, seed, { ...form, size: 1 }, sheet, 0, H.SIDE, argv.includes('--dealt') ? null : { maps: young.value, share: 1 });
  const inks = H.inksAt(dye, age), slant = 1.5, dust = Math.min(1, 2.718 * gas * (x / 0.8)), glow = 1 - Math.exp(-3 * dust);
  const d = H.dress(sheet, H.SIDE, slant, inks, { gas: Math.min(1, 1.6 * gas), young: Math.min(1, D.burnAt(x) / D.burnAt(0.3)), dust, glow: Math.max(0.35, glow) });
  const heart = H.heartTable(inks, 'disc', (1 - 0.7 * form.rag) * (1 + 0.8 * form.round)), px = new Uint32Array(w * h);
  const tip = Math.asin(1 / slant), far = 2.1, focal = w * 0.72, [s, c] = [Math.sin(tip), Math.cos(tip)];
  H.drawDisc(px, w, h, { x: 0, y: far * s, z: -far * c, yaw: 0, pitch: -tip, focal, fx: 0, fy: -s, fz: c, rx: 1, ry: 0, rz: 0, ux: 0, uy: c, uz: s }, 1, d, heart, 1, 0xff050703);
  png(path.join(out, `life-${seed}-${n + 1}.png`), px, w, h, 2);
  console.log(`  ${n + 1}: ${x} burn times, gas ${gas.toFixed(2)}, size ${form.size.toFixed(2)}, lumps ${form.rag.toFixed(2)}, arms ${form.arms.toFixed(2)}`);
}

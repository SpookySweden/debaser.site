/*
 * A GALAXY SEEN SMALL, one mark one cell: its light laid into marks that stand still in it, in a fixed order. The heart first; every next one where most light is left that no mark stands for yet. The nearer, the more of them, none ever larger,
 * none ever moves or goes: so nothing twinkles, and at 3, 8 and 30 cells it is one and the same galaxy.
 *   node Temp/GALAXY/small.cjs <out>      marks-<patch>.json: { kind, marks: [x, z, ink, y] in the galaxy's radius }, and the pictures
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { png } = require('../THE-VIEW/load.cjs'), { read } = require('./gas.cjs'), { who } = require('./who.cjs'), { see, cameraOf, VIEWS } = require('./light.cjs'), { paint, D, mix, GROUND, BAYER } = require('./looks.cjs');
const N = 128, MANY = 1000, INKS = { heart: D.butter, old: D.apricot, pale: D.cream, blue: mix(D.lightBlue, D.lilacWhite, 0.3), birth: D.rose, cold: mix(D.royalBlue, D.orchid, 0.55) };
/** How many marks a galaxy `cells` wide has: about four in ten of the cells it covers, never under three. */
const manyAt = (cells, most = MANY) => Math.min(most, Math.max(cells < 2 ? 1 : 3, Math.round(0.19 * cells * cells)));
/** The marks in their order. */
function marksOf(g, m) {
  const M = m.M, field = (a) => { const o = new Float64Array(N * N); let s = 0; for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) { const i = Math.min(N - 1, Math.floor((((x + 0.5) / M - 0.5) * m.box / 2.4 + 0.5) * N)), j = Math.min(N - 1, Math.floor((((y + 0.5) / M - 0.5) * m.box / 2.4 + 0.5) * N)); if (i < 0 || j < 0) continue; o[j * N + i] += a[y * M + x]; s += a[y * M + x]; } for (let i = 0; i < o.length; i += 1) o[i] /= s || 1; return o; };
  const giant = g.kind === 'giant', dwarf = g.kind === 'dwarf', parts = { old: field(m.old), pale: field(m.mid), blue: field(m.blue), birth: field(m.spark), cold: field(m.gas) }, share = giant ? { old: 1, pale: 0, blue: 0, birth: 0, cold: 0 } : dwarf ? { old: 0.2, pale: 0.2, blue: 0.42, birth: 0.1, cold: 0.08 } : { old: 0.26, pale: 0.12, blue: 0.4, birth: 0.08, cold: 0.14 };
  const at = (i) => ((i + 0.5) / N - 0.5) * 2.4, light = new Float64Array(N * N); for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const q = j * N + i, r = Math.hypot(at(i), at(j)); if (giant) parts.old[q] = Math.exp(-r / 0.24) * (r < 1.05 ? 1 : 0); for (const k in share) light[q] += share[k] * parts[k][q]; } { let s = 0; for (const v of light) s += v; for (let q = 0; q < light.length; q += 1) light[q] = (light[q] / s) ** 0.8; }
  const left = Float64Array.from(light), out = [], ink = (q) => { let best = 'old', b = 0; for (const [k, more] of [['old', 1], ['pale', 0.8], ['blue', 1], ['birth', 1.9], ['cold', 0.75]]) { const v = share[k] * parts[k][q] * more; if (v > b) { b = v; best = k; } } return best; };
  const take = (x, z, wide) => { for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const d = (at(i) - x) ** 2 + (at(j) - z) ** 2; if (d < 9 * wide * wide) left[j * N + i] *= 1 - Math.exp(-d / (wide * wide)); } };
  if (!dwarf) { out.push([0, 0, 'heart', 0]); take(0, 0, 0.28); }
  // (What a mark stands for grows smaller with every one: so the first few lie far apart, all round it, and the later ones between them.)
  while (out.length < MANY) { let best = 0, b = -1; for (let q = 0; q < left.length; q += 1) if (left[q] > b) { b = left[q]; best = q; } if (b <= 0) break; const k = out.length, x = at(best % N), z = at((best / N) | 0), luck = ((k * 0.7548777) % 1) - 0.5, r = Math.hypot(x, z), kind = ink(best); out.push([+(x + (((k * 0.618034) % 1) - 0.5) * (2.4 / N)).toFixed(4), +(z + (((k * 0.5698403) % 1) - 0.5) * (2.4 / N)).toFixed(4), giant ? (r < 0.16 ? 'heart' : k % 5 === 0 ? 'pale' : 'old') : r < 0.13 ? 'heart' : kind, +(luck * (giant ? 1.1 * r : dwarf ? 0.16 : 0.02)).toFixed(4)]); take(x, z, Math.max(0.008, 0.62 / Math.sqrt(k + 1))); left[best] = 0; }
  return out;
}
/** The marks of a galaxy `cells` wide into `px`: whole cells, whole inks. */
function put(px, w, h, view, cells, marks) { const c = cameraOf(view, w, h), n = manyAt(cells, marks.length); for (let k = n - 1; k >= 0; k -= 1) { const [X, Z, ink, Y] = marks[k], x = X - c.from[0], y = Y - c.from[1], z = Z - c.from[2], d = x * c.f[0] + y * c.f[1] + z * c.f[2], sx = Math.floor(w / 2 + ((x * c.r[0] + y * c.r[1] + z * c.r[2]) * c.focal) / d), sy = Math.floor(h / 2 - ((x * c.u[0] + y * c.u[1] + z * c.u[2]) * c.focal) / d); if (sx < 0 || sy < 0 || sx >= w || sy >= h) continue; const v = INKS[ink].map((q) => Math.round(255 * q)); px[sy * w + sx] = ((255 << 24) | (v[2] << 16) | (v[1] << 8) | v[0]) >>> 0; } return n; }
module.exports = { marksOf, put, manyAt, INKS };
if (require.main !== module) return;
const out = process.argv[2], [w, h] = [64, 36], g0 = GROUND.map((v) => Math.round(255 * v)), bare = ((255 << 24) | (g0[2] << 16) | (g0[1] << 8) | g0[0]) >>> 0; fs.mkdirSync(out, { recursive: true });
for (const [name, patch] of [['A', 5974], ['giant', 54], ['f', 5989]]) {
  const g = who(456, patch), m = read(path.join(__dirname, 'maps', `${name}.maps.gz`)), marks = marksOf(g, m), built = g.built(), base = VIEWS.whole({}), away = 32 / Math.hypot(...base.from), from = base.from.map((v) => v * away); fs.writeFileSync(`${out}/marks-${patch}.json`, JSON.stringify({ patch, cycle: 456, kind: g.kind, inks: INKS, marks }));
  const viewAt = (cells) => ({ ...base, from, to: [0, 0, 0], focal: (cells * 32) / (2 * w) }), hearth = (cells) => paint(g, m, see(g, m, { w, h, fine: 4, one: g.kind === 'spiral', dust: g.kind === 'giant' ? 0 : g.kind === 'dwarf' ? 0.5 : 1, view: viewAt(cells) }), 'hearth', built, { dots: 0 });
  for (const cells of [3, 8, 30]) { const px = new Uint32Array(w * h).fill(bare), n = put(px, w, h, viewAt(cells), cells, marks); png(`${out}/m-${patch}-${cells}.png`, px, w, h, 1, 0); console.log(`${g.kind} ${cells} cells: ${n} marks, ${px.filter((v) => v !== bare).length} cells lit`); }
  png(`${out}/h-${patch}-30.png`, hearth(30), w, h, 1, 0);
  // From 30 to 60 the glow comes in under the marks, cell by cell, by the page's own pattern; the marks stay.
  for (const [cells, much] of [[45, 0.5]]) { const px = new Uint32Array(w * h).fill(bare), glow = hearth(cells); for (let i = 0; i < px.length; i += 1) if (BAYER[(((i / w) | 0) & 3) * 4 + ((i % w) & 3)] < much) px[i] = glow[i]; put(px, w, h, viewAt(cells), cells, marks); png(`${out}/b-${patch}-${cells}.png`, px, w, h, 1, 0); }
}
// The sheet of them: node Temp/GALAXY/sheet.cjs <out>/sheet.png 2 <out>/sheet.json
const row = (k, n, w) => [5974,54,5989].map((p,i)=>`${out}/${k}-${p}-${n}.png|${['A spiral','A giant','A dwarf'][i]}, ${w}`);fs.writeFileSync(`${out}/sheet.json`,JSON.stringify({columns:3,title:'A GALAXY SEEN SMALL: ONE MARK, ONE CELL',under:'The marks stand still in the galaxy. Nearer, there are more of them, never larger ones. The heart comes first.',rows:[row('m',3,'3 cells'),row('m',8,'8 cells'),row('m',30,'30 cells: THE SEAM'),row('b',45,'45 cells: its glow comes in'),row('h',30,'30 cells as HEARTH, no marks')].map(p=>({name:'',pictures:p}))}));

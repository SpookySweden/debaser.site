/*
 * ONE KNOT, the last place to rest before a galaxy, and the way from it to one of its galaxies, down to where the galaxy is 30 cells wide and its own picture has taken over.
 *   node Temp/WHOLE/one-knot.cjs <out folder> --marks <folder with marks-<n>.json and m-<n>-<cells>.png> [--w 384] [--by 5]
 * True widths, in millions of light-years: a spiral is 0.143 wide, a giant 0.25, a dwarf 0.045. Galaxies are drawn in marks, one mark one cell: the first `manyAt(cells)` of an order that never changes.
 * What lies beyond: every galaxy one cell, most of them on the three threads that meet here.
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), sharp = require(require.resolve('sharp', { paths: [__dirname, process.cwd(), 'C:/DRIVES/G/debaser.site'] })), { random, png } = require('../THE-VIEW/load.cjs'), P = require('./paint.cjs'), opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i === -1 ? or : process.argv[i + 1]; };
const out = process.argv[2], from = opt('marks', ''), w = Number(opt('w', 384)), h = Math.round((w * 9) / 16), rnd = random(Number(opt('seed', 5))), ground = P.GROUNDS.signal, hex = P.hex, gauss = () => Math.sqrt(-2 * Math.log(Math.max(1e-9, rnd()))) * Math.cos(2 * Math.PI * rnd()), clamp = (v) => Math.max(0, Math.min(1, v)), ease = (v) => clamp(v) ** 2 * (3 - 2 * clamp(v)), mixed = (a, b, t) => a.map((v, q) => v + (b[q] - v) * t);
fs.mkdirSync(out, { recursive: true });
const KINDS = { spiral: [5974, 0.143], giant: [54, 0.25], dwarf: [5989, 0.045] }, marks = Object.fromEntries(Object.entries(KINDS).map(([k, [n]]) => [k, JSON.parse(fs.readFileSync(path.join(from, `marks-${n}.json`), 'utf8')).marks])), manyAt = (cells) => (cells < 2 ? 1 : Math.min(1000, Math.max(3, Math.round(0.19 * cells * cells))));
// The way the galaxy's own picture is seen: so that at 30 cells both are one.
const up = (38 * Math.PI) / 180, turn = (20 * Math.PI) / 180, roll = (-16 * Math.PI) / 180, norm = (v) => { const l = Math.hypot(...v); return v.map((a) => a / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], F = norm([-Math.cos(up) * Math.cos(turn), -Math.sin(up), -Math.cos(up) * Math.sin(turn)]), r0 = norm(cross(F, [0, 1, 0])), u0 = cross(r0, F), R = r0.map((v, i) => v * Math.cos(roll) + u0[i] * Math.sin(roll)), U = u0.map((v, i) => v * Math.cos(roll) - r0[i] * Math.sin(roll)), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const world = (x, y, z) => [0, 1, 2].map((i) => R[i] * x + U[i] * y + F[i] * z);
// The knot, as they truly are where threads meet: a crowd some 6 million light-years wide, one very great old galaxy in its middle, old gold ones close about it, blue spirals only farther out, dwarfs everywhere.
// Places in the picture's own axes (right, up, away), millions of light-years.
const all = [], add = (kind, x, y, z, note, size) => all.push({ kind, at: world(x, y, z), note, tip: norm([gauss(), gauss(), gauss()]), spin: 2 * Math.PI * rnd(), size: size || KINDS[kind][1] * (0.7 + 0.6 * rnd()) });
add('spiral', 1.75, -0.62, -0.4, 'here', 0.143); add('giant', -0.35, 0.12, 0, 'giant', 0.62); add('spiral', -2.25, -0.78, -0.3, 'meet', 0.17); add('spiral', -2.02, -0.62, -0.25, 'meet', 0.14); add('giant', 0.62, 0.62, 0.3, '', 0.3); add('giant', -1.25, 0.72, 0.2, '', 0.26);
const about = (l) => { const v = norm([gauss(), 0.8 * gauss(), gauss()]); return v.map((a) => a * l); };
for (let i = 0; i < 46; i += 1) { const [x, y, z] = about(0.25 + 1.5 * rnd() ** 1.3); add('giant', x - 0.3, y + 0.1, z, '', 0.05 + 0.13 * rnd() ** 2); } for (let i = 0; i < 26; i += 1) { const [x, y, z] = about(1.5 + 2 * rnd()); add('spiral', x, y, z); } for (let i = 0; i < 130; i += 1) { const [x, y, z] = about(0.2 + 3 * rnd() ** 0.9); add('dwarf', x, y, z); }
const INKS = ['daffodil', 'tangerine', 'light-blue', 'vellum', 'coral', 'light-blue', 'royal-blue', 'orchid'].map(hex), beyond = [], ways = [[-1, 0.42, 0.8], [0.9, 0.62, 1.1], [0.35, -0.9, 1.6]].map(norm);
for (let i = 0; i < 1500; i += 1) { const way = ways[i % 3], l = 2.2 + 90 * rnd() ** 1.5, wide = 0.55 + 0.05 * l; beyond.push({ at: world(...way.map((v, k) => v * l + wide * gauss() * (k === 2 ? 1 : 0.7) + 0.09 * l * Math.sin(l / 17 + k * 2))), ink: INKS[Math.floor(rnd() * 8)], luck: rnd() }); }
for (let i = 0; i < 520; i += 1) beyond.push({ at: world((rnd() - 0.5) * 260, (rnd() - 0.5) * 160, 15 + 190 * rnd()), ink: INKS[Math.floor(rnd() * 8)], luck: rnd() });
const home = all[0], middle = world(0, 0.1, 0);
async function shot(wide, name) {
  const px = new Uint32Array(w * h), put = (u, v, c) => { if (u < 0 || v < 0 || u >= w || v >= h) return false; px[v * w + u] = ((255 << 24) | (Math.round(c[2]) << 16) | (Math.round(c[1]) << 8) | Math.round(c[0])) >>> 0; return true; }; px.fill(((255 << 24) | (ground[2] << 16) | (ground[1] << 8) | ground[0]) >>> 0);
  const near = ease(Math.log(6 / wide) / Math.log(6 / 3.7)), aim = middle.map((v, i) => v + (home.at[i] - v) * near), away = 0.85 * wide, focal = 0.85 * w, see = (p) => { const q = p.map((v, i) => v - aim[i]), d = dot(q, F) + away; return d < 0.02 ? null : [w / 2 + (dot(q, R) * focal) / d, h / 2 - (dot(q, U) * focal) / d, d]; };
  // (Far things keep their light but for a floor: one cell each, as on the map. The nearer the goal, the darker what is behind it: the eye closes.)
  const eye = 1 - 0.55 * ease(Math.log(6 / wide) / Math.log(6 / 1.83)); let far = 0; for (const b of beyond) { const s = see(b.at); if (!s) continue; if (put(Math.floor(s[0]), Math.floor(s[1]), mixed(ground, b.ink, clamp((0.2 + 0.5 * b.luck ** 2) * eye * Math.min(1, 45 / s[2] + 0.35))))) far += 1; }
  const list = all.map((g) => ({ g, s: see(g.at) })).filter((a) => a.s).sort((a, b) => b.s[2] - a.s[2]), labels = []; let shown = 0;
  for (const { g, s } of list) {
    const cells = (g.size * focal) / s[2], one = g === home, much = Math.min(1, 0.55 + 0.05 * cells) * (one ? 1 : 0.55 + 0.45 * eye);
    if (one && [8, 15, 30].includes(Math.round(cells))) { const file = path.join(from, `m-${KINDS[g.kind][0]}-${Math.round(cells)}.png`), { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true }), x0 = Math.floor(s[0]) - info.width / 2, y0 = Math.floor(s[1]) - info.height / 2; for (let y = 0; y < info.height; y += 1) for (let x = 0; x < info.width; x += 1) { const q = 3 * (y * info.width + x), c = [data[q], data[q + 1], data[q + 2]]; if (c[0] + c[1] + c[2] > 18) put(x0 + x, y0 + y, c); } shown += 1; labels.push([s[0], s[1], cells, g]); continue; }
    const m = marks[g.kind], n = Math.min(m.length, manyAt(cells)), e1 = norm(cross(g.tip, [0.31, 0.2, 0.93])), e2 = cross(g.tip, e1), cs = Math.cos(g.spin), sn = Math.sin(g.spin), half = g.size / 2; let on = false;
    for (let k = n - 1; k >= 0; k -= 1) { const [x, z, ink, y] = m[k], p = one ? [x, y, z] : [0, 1, 2].map((i) => e1[i] * (x * cs - z * sn) + e2[i] * (x * sn + z * cs) + g.tip[i] * y), t = see(g.at.map((v, i) => v + p[i] * half)); if (t && put(Math.floor(t[0]), Math.floor(t[1]), mixed(ground, ink, much))) on = true; }
    if (on) { shown += 1; labels.push([s[0], s[1], cells, g]); }
  }
  png(path.join(out, `${name}.png`), px, w, h, Number(opt('by', 5))); const goal = see(home.at), cells = (home.size * focal) / goal[2]; console.log(`${name}: ${wide.toFixed(2)} million light-years wide, the goal ${cells.toFixed(1)} cells, ${shown} galaxies of the knot, ${far} beyond`); return labels;
}
// The widths at which the goal is 8, 15 and 30 cells: found, not typed.
const widthFor = (cells) => (home.size * 0.85 * w) / (0.85 * cells), D = (cells) => widthFor(cells);
(async () => {
  const ways2 = [['ahead', 22], ['knot', 6], ['w-15', D(15)], ['w-30', D(30)]], labels = {}; for (const [n, wide] of ways2) labels[n] = await shot(wide, n);
  // The same knot at rest: its map. Only words, over the same picture.
  const by = Number(opt('by', 5)), said = labels.knot.filter(([x, y, c, g]) => (g.note || c > 11) && x > 6 && x < w - 40 && y > 8 && y < h - 8).sort((a, b) => (b[3].note ? 1 : 0) - (a[3].note ? 1 : 0) || b[2] - a[2]).slice(0, 9), boxes = [], text = [], word = (x, y, t, fill) => { const wide = t.length * 4.4, bx = [x, y - 7, x + wide, y + 2]; if (boxes.some((b) => bx[0] < b[2] && bx[2] > b[0] && bx[1] < b[3] && bx[3] > b[1])) return; boxes.push(bx); text.push(`<text x="${x * by}" y="${y * by}" fill="${fill}">${t}</text>`); };
  let met = false; for (const [x, y, c, g] of said) { if (g.note === 'meet') { if (!met) word(x - 14, y + 22, 'THESE TWO WILL MEET', '#ff8f86'); met = true; } else word(x + Math.min(c, 26) / 2 + 3, y + 3, g.note === 'giant' ? 'THE GREAT ONE' : g.kind.toUpperCase(), g.kind === 'giant' ? '#ffd27a' : '#cfe0ff'); }
  const bar = (w / 6) * by; text.push(`<text x="${12 * by}" y="${(h - 10) * by}" fill="#fff">1 MILLION LIGHT-YEARS</text><rect x="${12 * by}" y="${(h - 7) * by}" width="${bar}" height="${by}" fill="#fff"/>`);
  await sharp(path.join(out, 'knot.png')).composite([{ input: Buffer.from(`<svg width="${w * by}" height="${h * by}"><g font-family="Verdana, Arial" font-weight="700" font-size="${7 * by}" paint-order="stroke" stroke="#030705" stroke-width="${by}">${text.join('')}</g></svg>`) }]).toFile(path.join(out, 'knot-map.png'));
})();

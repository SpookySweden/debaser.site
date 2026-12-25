/* The new way from within, as a thing any ride can put on: its suns, its dust with an edge, its rags. `PLANT` is where it takes the grains' place; `putOn` hangs it in. And `seen`: what the survey counts in a picture. */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { drawStars, edgeOf, stat } = require('./stars.cjs'), { time, newList, gather, layAll } = require('./near.cjs'), ROOT = path.join(__dirname, '..', '..');
const PLANT = ['starfieldplus/hearth-live.ts', '      drawGrainsIn(pixels,', '      if (globalThis.__inside) globalThis.__inside(pixels, w, h, camera, unit, look, share * deep, ask.ground); else drawGrainsIn(pixels,'];
/** The rags are the gas's own, seen from among it: from above, the disc's own clouds are what one sees. (`low`: how high over the disc they go, in radii.) */
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const flat = (F, u, v, slice) => { const n = 96, X = u * n, Y = v * n, i = Math.floor(X), j = Math.floor(Y), a = X - i, b = Y - j, w = (k) => ((k % n) + n) % n, S = slice * n * n, p = F[S + w(j) * n + w(i)], q = F[S + w(j) * n + w(i + 1)], r = F[S + w(j + 1) * n + w(i)], s = F[S + w(j + 1) * n + w(i + 1)]; return (p + (q - p) * a + (r + (s - r) * a - p - (q - p) * a) * b) / 255; };
const settings = (age, set) => ({ many: age === 'old' ? 36 : 40, old: 1, blue: age === 'old' ? 1.3 : 3, knots: age === 'old' ? 0 : 0.5, layers: age === 'old' ? null : { most: [0.3, 0.65, 0.65, 0.5], edge: [0.25, 0.75] }, heart: 7000, rags: 0.6, ragsBy: [0, 0.5, 1, 1], low: [0.03, 0.09], level: [2.6, 1.9, 1.1, 0.7, 0.5, 0.35], bright: 1, least: 0.2, few: 3, edge: [1.1, 2.4], glow: [1.6, 3.4], most: age === 'old' ? 0.8 : 1, glare: age === 'old' ? 1.2 : 2.5, look: age === 'old' ? { cold: [0.3, 0.1], blue: [1, 0.8], dust: [0.7, 1.9], old: [0.27, 0.16], heart: 0.4 } : { cold: [0.55, 0.3], blue: [1.3, 5], dust: [0.5, 1.3], old: [0.27, 0.02], births: [0, 0.06], young: [0, 0.1], heart: 0.25 }, ...set });
/** ...and the small holes among the suns, thousands of light-years wide as they were listed, are one dot here (they grow when one goes to one: not on the bench). Held on to until one is some hundred light-years from a sun; and down into the disc over more rolls. */
/** Down between the arms; up a little over the neighbourhood, where one chooses; level again on the way to the one sun. */
const ROAD = [['starfieldplus/posts.ts', 'out: [0.085, 0.19]', 'out: [0.004, 0.012]'], ['starfieldplus/posts.ts', '[0.13, 0.03], [0.08, 0.026]]', '[0.13, 0.028], [0.07, 0.028], [0.035, 0.013], [0.016, 0.0035], [0.006, 0.0008]]']];
const CURES = [...ROAD, ['starfieldplus/draw-holes.ts', '      if (hole.giant === true || near <= 0) continue;\n      if (plain', '      if (hole.giant === true || near <= 0 || globalThis.__inside) continue;\n      if (plain'], ['starfieldplus/draw-bodies.ts', '    if (s.kind[n] === 3) {\n', '    if (s.kind[n] === 3) {\n      s.rad[n] = Math.min(s.rad[n], 1);\n'], ['starfieldplus/posts.ts', 'leaves: [0.075, 0.15]', 'leaves: [0.004, 0.012]'], ['starfieldplus/posts.ts', 'from: [1.5, 1.08]', 'from: [1.5, 0.8]']];
function putOn(me, g, age, O) {
  const Z = me.L('starfieldplus/posts-haze.ts'), CSS = fs.readFileSync(path.join(ROOT, 'app/theme/tokens.css'), 'utf8'), D = (n) => { const x = new RegExp('--dye-' + n + ':\\s*#([0-9a-fA-F]{6})').exec(CSS)[1]; return [0, 2, 4].map((k) => parseInt(x.slice(k, k + 2), 16)); };
  const INKS = age === 'old' ? { old: ['butter', 'butter', 'amber', 'apricot', 'apricot', 'tangerine', 'tangerine', 'light-red', 'vellum', 'butter', 'apricot'].map(D), young: ['vellum', 'light-blue'].map(D) } : { old: ['vellum', 'butter', 'butter', 'apricot', 'tangerine', 'cream', 'white'].map(D), young: ['light-blue', 'lilac-white', 'white', 'light-blue'].map(D) };
  const FOLDS = me.L('starfieldplus/nebula/folds.ts').foldsTable(), LIST = (O.near ? ['light-red', 'light-red', 'tangerine', 'apricot', 'vellum', 'cream'] : ['light-red', 'tangerine', 'apricot', 'butter', 'vellum', 'light-blue']).map(D), SCALE = Uint32Array.from({ length: 256 }, (_, n) => { const u = (n / 255) * 4.999, i = u | 0, a = u - i, c = [0, 1, 2].map((k) => Math.round(LIST[i][k] + (LIST[i + 1][k] - LIST[i][k]) * a)); return ((255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0; });
  Object.assign(Z.LOOK, O.look);
  globalThis.__inside = (px, w, h, camera, unit, look, share, ground) => {
    const map = look.lit ?? look.map, seen = Z.seenThrough;
    if (!map || !seen.sky) return;
    const low = 1 - smooth(O.low[0], O.low[1], Math.abs(camera.y) / unit);
    if (!O.veiled) edgeOf(px, w, h, seen, ground, O.glow, O.most * share, camera, unit, FOLDS, O.rags * share * low, { ...O, down: low });
    if (age === 'old') Z.drawGrainsIn(px, w, h, camera, unit, g.portrait.grains, SCALE, share * 0.8, 1);
    // (Suns stand in clouds and gaps, great and small, as the gas they came of did.)
    const blob = (x, z, s, k) => flat(FOLDS, x * s + 0.37, z * s + 0.61, k), clump = O.near ? (x, z) => Math.min(7, 0.05 + 0.95 * (blob(x, z, 2.6, 11) / 0.5) ** 3.6 * (0.2 + 0.8 * (blob(x, z, 9, 47) / 0.5) ** 4)) : null, list = O.near ? newList() : null, INK2 = { ...INKS, rose: [255, 92, 150], blue: D('light-blue') };
    drawStars(px, w, h, camera, unit, { map, side: 256, box: 2.8, maps: 5, seed: look.seed & 0xffff, young: age === 'old' ? 0.08 : 1 }, seen, INKS, { ...O, clump, list, bright: O.bright * share });
    if (list) { const N = { suns: 1, great: 1.6, groups: 1.4, spill: 13, glows: 0.75, stream: 1400, ...(age === 'old' ? { clouds: 260, lights: 0, balls: 170, young: 0.06 } : { clouds: 620, lights: 190, balls: 60, young: 1 }), ...O.near, clump, veiled: O.veiled, arms: O.arms, inks: INK2, share }; const t0 = performance.now(); gather(list, camera, unit, w, h, { map, side: 256, box: 2.8, maps: 5, seed: look.seed & 0xffff }, N); time.gather.push(performance.now() - t0); if (O.veiled) for (const q of list.dots) q[6] *= O.veiled(q[0], q[1], q[2]); layAll(px, w, h, list, ground, FOLDS, N, camera, unit); stat.near = [list.dots.length, list.clouds.length]; }
  };
}
/** The survey's numbers of a picture (`Temp/WAYS/ride.cjs` on claude/the-ways-survey, the same sums): black %, light in areas, rows, hues, change since `was`. */
function seen(px, was, W, H, ground) {
  const n = W * H, lum = new Float32Array(n), at = (p, i) => { const c = p[i] || ground; return [c & 255, (c >>> 8) & 255, (c >>> 16) & 255]; }, of = ([r, g, b]) => 0.3 * r + 0.59 * g + 0.11 * b, hues = new Float64Array(12); let black = 0, change = 0;
  for (let i = 0; i < n; i += 1) { const c = at(px, i), l = of(c), [r, g, b] = c, most = Math.max(r, g, b), d = most - Math.min(r, g, b); lum[i] = l; if (was) change += Math.abs(l - of(at(was, i))); if (l < 8) { black += 1; continue; } if (d > 12) hues[Math.floor((most === r ? ((g - b) / d + 6) % 6 : most === g ? (b - r) / d + 2 : (r - g) / d + 4) * 2) % 12] += d; }
  const blocks = []; for (let y = 0; y + 8 <= H; y += 8) for (let x = 0; x + 8 <= W; x += 8) { let s = 0; for (let v = 0; v < 8; v += 1) for (let u = 0; u < 8; u += 1) s += lum[(y + v) * W + x + u]; blocks.push(s / 64); }
  const m = blocks.reduce((a, b) => a + b, 0) / blocks.length, area = Math.sqrt(blocks.reduce((a, b) => a + (b - m) ** 2, 0) / blocks.length); let near = 0, second = 0;
  for (let y = 0; y < H - 2; y += 1) for (let x = 0; x < W - 2; x += 1) { const i = y * W + x; near += Math.abs(lum[i] - lum[i + W]) + Math.abs(lum[i] - lum[i + 1]); second += Math.abs(lum[i] - lum[i + 2 * W]) + Math.abs(lum[i] - lum[i + 2]); }
  const whole = hues.reduce((a, b) => a + b, 0);
  return `black ${((100 * black) / n).toFixed(0)} area ${area.toFixed(1)} rows ${(near / Math.max(1, second)).toFixed(2)} hues ${[...hues].filter((v) => v > whole * 0.05).length} change ${was ? (change / n).toFixed(1) : '-'}`;
}
module.exports = { CURES, PLANT, settings, putOn, seen, stat, time };

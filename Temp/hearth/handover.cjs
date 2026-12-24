/*
 * The hand-over, looked at and counted: HEARTH as it was (`--was`, a commit) beside HEARTH now, the same rolls out of a spiral and back.
 *   node Temp/hearth/handover.cjs <out folder> [--was ea2fafb47]
 * Before HEARTH comes and when it has all of the galaxy every cell must be as it was (but in the first picture after it has gone, in which the one before still glows on: AFTERGLOW; with `--no-glow` in that one too); between, a strip of pictures (above as it was, below now) at the same shares of it. And still 2's three pictures, today | was | now.
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict'), { side, dotOf, into, png, ROOT } = require('./kit.cjs'), opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; }, out = process.argv[2], WAS = opt('was', 'ea2fafb47'), w = 384, h = 216; void dotOf; void into;
fs.mkdirSync(out, { recursive: true });
// (The film's own spiral, its rolls and its moments: `film.cjs`, not run.)
const film = fs.readFileSync(path.join(__dirname, 'film.cjs'), 'utf8'), PARTS = new Function('require', '__dirname', '__filename', 'process', `${film.slice(film.indexOf("'use strict'"), film.lastIndexOf('(async () => {'))}; return PARTS;`)(require, __dirname, __filename, process);
const GLOW = process.argv.includes('--no-glow') ? { over: { afterglow: 0 } } : {}, see = (root, hearth) => { const me = side(root, { hearth, f: 0.3, ...GLOW }), got = []; me.by = 0; if (hearth) { const L = me.L('starfieldplus/hearth-live.ts'), was = L.hearthNow; L.hearthNow = (...a) => { const r = was(...a); me.by = r.by; return r; }; } PARTS.spiral.run(me, (f) => { me.by = 0; me.draw(); got[f] = { px: me.px.slice(), by: me.by }; }); return got; };
const today = see(ROOT, false), was = see(WAS, true), now = see(ROOT, true);
 let glows = 0, calm = 0, worst = 0, many = 0, where = '';
now.forEach((q, f) => { assert.equal(q.by, was[f].by); let d = 0; for (let i = 0; i < q.px.length; i += 1) if (q.px[i] !== was[f].px[i]) d += 1; if (q.by > 0 && q.by < 1) return; calm += 1; if (d > 0 && !process.argv.includes('--no-glow') && f > 0 && now[f - 1].by > 0 && now[f - 1].by < 1) { glows += 1; return; } if (d > 0) { many += 1; if (d > worst) { worst = d; where = `picture ${f}, HEARTH ${q.by}`; } } });
console.log(`HANDOVER ${calm} pictures before it comes or when it has all: ${many} differ from ${WAS}${many ? `, at most ${worst} cells of ${w * h} (${where})` : ''}, and ${glows} just after it in which the one before glows on; ${now.filter((q) => q.by > 0 && q.by < 1).length} between`);
const sheet = (name, rows) => { const cols = Math.max(...rows.map((r) => r.length)), W = cols * (w + 6) - 6, H = rows.length * (h + 6) - 6, all = new Uint32Array(W * H).fill(0xff404040); rows.forEach((r, y) => r.forEach((px, x) => { for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) all[(y * (h + 6) + j) * W + x * (w + 6) + i] = px[j * w + i] || 0xff050703; })); png(path.join(out, name), all, W, H, 2); };
const at = [0.08, 0.2, 0.32, 0.5, 0.75].map((b) => now.findIndex((q, f) => f > 60 && q.by >= b)); console.log(`HANDOVER strip at HEARTH ${at.map((f) => now[f].by.toFixed(2)).join(', ')} (pictures ${at.join(', ')})`);
sheet('strip.png', [at.map((f) => was[f].px), at.map((f) => now[f].px)]); sheet('still-2.png', [112, 134, 152].map((f) => [today[f].px, was[f].px, now[f].px]));
// How much the light leaps from one picture to the next, against how it was.
const light = (px) => { let s = 0; for (const p of px) s += 0.3 * (p & 255) + 0.5 * ((p >>> 8) & 255) + 0.2 * ((p >>> 16) & 255); return (100 * s) / px.length / 255; }, leaps = (g) => Math.max(...g.slice(1).map((q, f) => (q.by > 0 && q.by < 1 ? Math.abs(light(q.px) - light(g[f].px)) : 0))); console.log(`HANDOVER the greatest change of all the light from picture to picture, in 100: was ${leaps(was).toFixed(2)}, now ${leaps(now).toFixed(2)}, today ${Math.max(...today.slice(1).map((q, f) => Math.abs(light(q.px) - light(today[f].px)))).toFixed(2)}`);
process.exit(many ? 1 : 0);

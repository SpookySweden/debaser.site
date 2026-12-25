// THE SEAS THAT SHRINK, looked at: the site's own picture, BEFORE beside NEW, grown land and readable ground on both sides.
//   node Temp/seas-that-shrink/look.cjs out.png [--kind desert --nth 2] [--sea 0 | --sort salt] [--aways 3,1.4,1.1,1.03,1.012] [--rain 1] [--read 1] [--at floor|shore|middle] [--only new] [--all: life, dunes and thirst too]
const path = require('node:path'), sharp = require('sharp'); const { withLand, readBy, bench, rgb } = require('../land-by-rain/view.cjs');
const unit = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); };
function both(plants) { const L = withLand(plants); L.SEAS = L.get(path.join(bench.TERRAIN, 'grown', 'seas.ts')); if (process.argv.includes('--all')) { L.LIFE.GROWN.on = true; L.LIFE.GROWN.dunes = true; L.LIFE.GROWN.thirst.on = true; } return L; }
/** A world made with the seas shrunk, or as it was. */
function made(L, kind, nth, on) { L.SEAS.GROWN.seas = on; const got = bench.worldOf(L, kind, 0, idOf(L, kind, nth)); L.SEAS.GROWN.seas = false; return got.w; }
/** The body of the nth world of a kind, by its first facts alone: no other world is made on the way. */
function idOf(L, kind, nth) { L.BODIES ??= L.Bo.makeBodies(L.systems); let left = nth; for (const e of L.BODIES) for (const b of e.bodies) { if (b.kind === 'gas' || b.kind === 'anomaly' || b.moon !== -1 || b.planet < 0 || L.PLANET.worldBasics(b, e.suns[0]).kind !== kind) continue; if (left-- === 0) return b.id; } throw new Error(`no ${kind} ${nth}`); }
/** Its fallen seas, the most floor first; `salt`: those with salt. */
function fallen(L, w, salt = false) { const { IS, EACH } = L.SEAS; const e = w.seas.each; return Array.from({ length: e.length / EACH }, (_, n) => ({ n, ...Object.fromEntries(Object.entries(IS).map(([k, i]) => [k, e[n * EACH + i]])) })).filter((s) => s.FELL > 0 && Math.abs(s.Y) < 0.85 && (!salt || s.LESS >= 10)).sort((a, b) => b.AREA - b.LEFT - a.AREA + a.LEFT); }
/** A place on a sea's floor so much of the way down (0 the old shore, 1 the last water), and the way toward the water. */
function onFloor(L, w, s, share) { let best = null, top = 9; const m = unit([s.X, s.Y, s.Z]), r = Math.sqrt(s.AREA) * 1.2; const el = Math.hypot(m[0], m[2]), e = [m[2] / el, 0, -m[0] / el], n = [m[1] * e[2], m[2] * e[0] - m[0] * e[2], -m[1] * e[0]];
  for (let j = -40; j <= 40; j += 1) for (let i = -40; i <= 40; i += 1) { const q = unit(m.map((v, k) => v + (e[k] * i + n[k] * j) * r / 40)); if (!L.SEAS.fallAt(w.seas, ...q, false) || L.SEAS.FALLEN[10] !== s.n) continue; const h = L.PLANET.sampleBefore(w, ...q, 0.006, false); const v = Math.abs(-h / s.FELL - share) + 0.15 * Math.hypot(i, j) / 40; if (h < 0 && v < top) { top = v; best = q; } }
  best ??= m; const D = 0.01; let dir = [0, 0, 0]; for (let a = 0; a < 16; a += 1) { const t = e.map((v, k) => v * Math.cos(a * Math.PI / 8) + n[k] * Math.sin(a * Math.PI / 8)); const h = L.PLANET.sampleBefore(w, ...unit(best.map((v, k) => v + t[k] * D)), 0.006, false); dir = dir.map((v, k) => v - t[k] * h); }
  const d = dir[0] * best[0] + dir[1] * best[1] + dir[2] * best[2]; return { g: best, t: unit(dir.map((v, k) => v - d * best[k])) }; }
/** The grown land of a world, and all the pieces a camera so high over a place would have asked for. */
function landOf(L, w) { const land = L.pieces.makeLand(w); land.world = L.pieces.whole(L.pieces.worldSteps(w)); return land; }
const growAll = (L, land, g, high) => { for (const n of L.live.wantedAt(g, high, 1.6)) if (high < 0.5 || L.ball.whereIs(n).l < 2) L.pieces.whole(L.pieces.pieceSteps(land, n)); };
module.exports = { idOf, both, made, fallen, onFloor, landOf, growAll, bench, rgb, readBy, unit };
if (require.main === module) (async () => {
  const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args[i + 1]; }; const kind = opt('kind', 'desert'), nth = +opt('nth', 2);
  const L = both(); L.FIN.READ.on = opt('read', '1') === '1'; const shrunk = made(L, kind, nth, true); const list = fallen(L, shrunk, opt('sort', '') === 'salt'); const s = list[+opt('sea', 0)]; console.log(`${kind} ${nth}, sea ${s.n}: ${s.AREA.toFixed(3)} to ${s.LEFT.toFixed(3)}, down ${s.FELL.toFixed(3)} of ${s.DEEP.toFixed(3)}, ${s.LESS.toFixed(1)} times less, salt at ${s.SALT.toFixed(2)}`);
  const over = onFloor(L, shrunk, s, +opt('share', 0.5)); const W = 480, H = 270, S = 2; const cols = opt('only', '') === '' ? ['old', 'new'] : [opt('only')]; const rows = opt('aways', '3,1.4,1.1,1.03,1.012').split(',').map(Number); const parts = [];
  for (const [c, who] of cols.entries()) { L.SEAS.GROWN.seas = who === 'new'; const w = made(L, kind, nth, who === 'new'); L.SEAS.GROWN.seas = who === 'new'; const land = opt('rain', '1') === '1' ? landOf(L, w) : null;
    for (const [r, away] of rows.entries()) { const from = performance.now(); if (land !== null) growAll(L, land, over.g, away - 1); readBy(L, land); let last = null; bench.fly(L, { kind, id: idOf(L, kind, nth), path: 'still', frames: 1, away, over, clouds: args.includes('--clouds') }, (f) => { last = f; }); console.log(`${who} ${away}: ${(performance.now() - from).toFixed(0)} ms`); parts.push({ input: await sharp(rgb(last.px, W, H, S), { raw: { width: W * S, height: H * S, channels: 3 } }).png().toBuffer(), left: c * (W * S + 8), top: r * (H * S + 8) }); } }
  await sharp({ create: { width: cols.length * (W * S + 8) - 8, height: rows.length * (H * S + 8) - 8, channels: 3, background: '#000' } }).composite(parts).png().toFile(args[0]);
})();

// THE SEAS THAT SHRINK, what its benches share: worlds made with the seas fallen or not, and places on their floors. Node alone: nothing here draws a file or a film, so a computer without those tools can run what needs only this.
const path = require('node:path'); const bench = require('../terrain-readable/lib.cjs'); const { TERRAIN } = bench;
/** The site's own code with the grown land's beside it, in one set of files, and how the land is read (as Temp/land-by-rain/view.cjs has them, which brings its pictures with it). */
function withLand(opts) { const L = bench.load(opts); const of = (n) => L.get(path.join(TERRAIN, 'grown', `${n}.ts`)); for (const n of ['switch', 'ball', 'grid', 'pieces', 'ask', 'ground', 'live', 'helper']) L[n] = of(n); L.T.facePoint = L.TL.facePoint; return L; }
const readBy = (L, land) => { L.switch.GROWN.rain = land !== null; L.switch.landHand.asked = true; L.TL.landUnder.read = land === null ? null : (w, x, y, z, wide) => L.ground.groundAt(land, x, y, z, wide); };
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
module.exports = { idOf, both, made, fallen, onFloor, landOf, growAll, bench, readBy, unit };

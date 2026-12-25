// METRE's bench (docs/lanes/metre/): the ladder's bench, and level 8 on it. A piece with all it needs, places on the ball, the valley's worlds.
const path = require('node:path'), X = require('../world-ladder/lib.cjs'); const DIR = path.join(X.OUT, '..', '..', '..', 'app/lib/backdrops/starfieldplus/terrain/metre');
/** `plants`: [[file of metre/, from, to], ...], put in in memory, each found exactly once. */
function open({ plants = [], on } = {}) {
  const fs = require('node:fs'), os = require('node:os'); let L;
  if (plants.length === 0) L = X.open({}, on); else {
    // (The loader reads a planted copy instead of the file; it resolves what that imports from the real folder.)
    const load = require('../terrain-bake2/loader.cjs'), make = load.makeLoader, over = {}, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'metre-')); for (const [f, from, to] of plants) { const real = path.join(DIR, f); const t = over[real] ? fs.readFileSync(over[real], 'utf8') : fs.readFileSync(real, 'utf8').replace(/\r\n/g, '\n'); if (t.split(from).length !== 2) throw new Error(`plant not found once in ${f}: ${from.slice(0, 80)}`); over[real] = path.join(dir, f); fs.writeFileSync(over[real], t.replace(from, () => to)); }
    load.makeLoader = (o) => make({ ...o, ...over }); try { L = X.open(); } finally { load.makeLoader = make; }
  }
  const of = (n) => L.get(path.join(DIR, `${n}.ts`)); L.NET = of('net'); L.FIELD = of('field'); L.LINES = of('lines'); L.KIND = of('kinds'); L.LISTS = of('lists'); L.MAKE = of('make'); L.READ = of('read'); L.HELPER = of('helper'); return L;
}
const T = { took: 0 };
/** A piece of level 8; its FIELD parents grown first. Kept on `land.metre`. */
function metre(L, land, name) { land.metre ??= new Map(); const had = land.metre.get(name); if (had) return had; for (const p of L.NET.metreParents(name)) X.grow(L, land, p); const t = X.now(), m = L.MAKE.makeMetre(land, name); T.took = X.now() - t; land.metre.set(name, m); return m; }
const placeOf = (L, name, x, y) => { const o = L.ball.whereIs(name), P = new Float64Array(3); L.TL.facePoint(o.f, o.a0 + ((x - 16) / 128) * o.side, o.b0 + ((y - 16) / 128) * o.side, P); return [...P]; };
const within = (L, name, q) => { const o = L.ball.whereIs(name); L.ball.onFace(o.f, ...q); return [((L.ball.ON[0] - o.a0) / o.side) * 128 + 16, ((L.ball.ON[1] - o.b0) / o.side) * 128 + 16]; };
/** Down the ladder from a COUNTRY spot onto the middle of its river at FIELD: a unit point on the line, its water, the way it goes. */
function onRiver(L, land, q, least = 0.6) { let water = 0; for (let l = 3; l <= 7; l += 1) { const p = X.growAt(L, land, l, q), [x, y] = X.within(L, p.name, q), r = L.DEEP.riversOf(land, p.name, 4); let best = -1, far = 1e9; if (water === 0) for (let k = 0; k < r.length; k += 8) if (Math.hypot(r[k] - x, r[k + 1] - y) < 9) water = Math.max(water, r[k + 6]); for (let k = 0; k < r.length; k += 8) { const d = Math.hypot(r[k] - x, r[k + 1] - y); if (r[k + 6] > water * least && d < far && r[k] > 16 && r[k + 1] > 16 && r[k] < 144 && r[k + 1] < 144) { far = d; best = k; } } if (best < 0) return null; q = X.placeOf(L, p.name, r[best], r[best + 1]); water = r[best + 6]; if (l === 7) return { q, water, ahead: X.placeOf(L, p.name, r[best + 3], r[best + 4]) }; } return null; }
/** A river of the valley's size near a COUNTRY spot: on its VALE piece, `lo` to `hi` square metres of water, the more land rises beside it the better; then down to FIELD. */
function smallRiver(L, land, q, lo = 1.5e7, hi = 5e7, nth = 0) {
  const p = X.growAt(L, land, 4, q), r = L.DEEP.riversOf(land, p.name, 4), list = []; for (let k = 0; k < r.length; k += 8) { const x = Math.round(r[k]), y = Math.round(r[k + 1]); if (r[k + 6] < lo || r[k + 6] > hi || x < 26 || y < 26 || x > 134 || y > 134 || r[k + 2] < 5) continue; let hi1 = 0; for (let b = -3; b <= 3; b += 1) for (let a = -3; a <= 3; a += 1) hi1 = Math.max(hi1, p.h[(y + b) * 160 + x + a] - r[k + 2]); list.push([hi1, k]); } if (list.length === 0) return null; list.sort((a, b) => b[0] - a[0]); const k = list[Math.min(list.length - 1, nth * 7)][1]; q = X.placeOf(L, p.name, r[k], r[k + 1]); let water = r[k + 6];
  for (let l = 5; l <= 7; l += 1) { const f = X.growAt(L, land, l, q), [x, y] = X.within(L, f.name, q), s = L.DEEP.riversOf(land, f.name, 40); let best = -1, far = 1e9; for (let c = 0; c < s.length; c += 8) { const d = Math.hypot(s[c] - x, s[c + 1] - y); if (s[c + 6] > water * 0.6 && d < far && s[c] > 16 && s[c + 1] > 16 && s[c] < 144 && s[c + 1] < 144) { far = d; best = c; } } if (best < 0) return null; q = X.placeOf(L, f.name, s[best], s[best + 1]); water = s[best + 6]; if (l === 7) return { q, water, rise: list[Math.min(list.length - 1, nth * 7)][0] }; }
  return null;
}
module.exports = { smallRiver, ...X, open, metre, T, placeOf, within, onRiver, ladder: X, DIR };

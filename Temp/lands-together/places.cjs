// Places on a world, found by the land itself: `range`, `valley`, `side` (land-by-rain/stand.cjs: grown worlds only), `sand` (a sea of loose sand by other ground), `floor` (a dried sea's shore, looking in), `belt` (grass thinning out), `river` (a wood or a green bank by a grown river in dry land).
const B = require('./lib.cjs');
const step = (q, t, d) => B.unit(q.map((v, i) => v + t[i] * d));
const flatTo = (q, p) => { const t = p.map((v, i) => v - q[i]); const d = B.dot(t, q); return B.unit(t.map((v, i) => v - d * q[i])); };
const ways = (q) => { const e = B.unit([q[2], 0, -q[0]]); const n = B.cross(q, e); return Array.from({ length: 12 }, (_, k) => e.map((v, i) => v * Math.cos((k * Math.PI) / 6) + n[i] * Math.sin((k * Math.PI) / 6))); };
function find(L, w, what, nth = 0) {
  if (['range', 'valley', 'side'].includes(what)) return require('../land-by-rain/stand.cjs').places(L, w.land, what, nth + 1)[nth];
  const K = L.T.BIOME; const { grower } = require('../who-lives-where/measure.cjs'); let net = null; if (w.land === null) { net = L.T.makeRivers(w.w); L.T.bakeRiversSome(net, Infinity); } const G = grower(L, w.w, net); const kind = (q, level = 5) => G.at(...q, level);
  const is = { sand: [K.LOOSE_SAND, K.HALF_SAND], floor: [K.MUD], belt: [K.BELT_1, K.BELT_2, K.BELT_3, K.BELT_HOT_1, K.BELT_HOT_2, K.BELT_HOT_3], river: [K.SHELF] }[what]; const not = { sand: [K.BARE, K.THIN_SAND, K.GRASS, K.SAVANNA], floor: [K.SALT, K.BLUSH, K.BLOOM, K.SEA], belt: [K.GRASS, K.SAVANNA, K.COLD_DESERT, K.HOT_DESERT], river: [K.FOREST, K.GRASS, K.SAVANNA, K.JUNGLE] }[what];
  const pts = L.T.fibonacci(4000); const list = [];
  for (let k = 0; k < 4000; k += 1) { const q = [pts[k * 3], pts[k * 3 + 1], pts[k * 3 + 2]]; if (Math.abs(q[1]) > 0.7 || !is.includes(kind(q, what === 'river' ? 6 : 5))) continue; let best = null; for (const t of ways(q)) { let [a, b] = [0, 0]; for (const d of [0.01, 0.02, 0.035, 0.05, 0.07]) { const v = kind(step(q, t, d)); if (is.includes(v)) a += 1; if (not.includes(v)) b += 1; } const mark = Math.min(a, 3) + Math.min(b, 3); if (best === null || mark > best.mark) best = { g: step(q, t, -0.01), t, mark }; } list.push(best); }
  list.sort((a, b) => b.mark - a.mark); const out = []; for (const p of list) { if (out.every((o) => B.dot(o.g, p.g) < 0.97)) out.push({ g: p.g, t: flatTo(p.g, step(p.g, p.t, 0.1)), mark: p.mark }); if (out.length > nth) break; }
  if (out[nth] === undefined) throw new Error(`no ${what} ${nth} on ${w.id}`); return out[nth];
}
module.exports = { find, step, flatTo };

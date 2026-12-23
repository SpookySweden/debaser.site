// A round world as the look (ground-living.ts) asks for it: heights, slope, sea, cover and rivers at any place and any fineness, grown when first asked for.
const G = require('./grid.cjs');
const { smooth, clamp } = G;
/** The finenesses hand over to one another by how wide a cell of the picture is beside their samples: a sample is never wider than about a cell and a half. */
const FROM = 1.5;
function roundLive(R, INK, { finest = 3 } = {}) {
  const S = R.SPACING;
  /** Which fineness a cell wants, and how far it is on its way to the next. */
  const level = (wide) => { let l = 0; while (l < finest && S[l] > wide * FROM) l += 1; if (l === 0) return [0, 1]; const t = l === finest && wide * FROM < S[l] ? 1 : smooth(S[l - 1] / FROM, (S[l - 1] / FROM) * 0.45, wide); return [l, t]; };
  // (One place is asked for many things one after another: found once.)
  let lx = 9, ly = 9, lz = 9, ll = -1, last = null;
  const say = (l, q) => { if (l === ll && q[0] === lx && q[1] === ly && q[2] === lz) return last; lx = q[0]; ly = q[1]; lz = q[2]; ll = l; last = R.sayAt(l, q); return last; };
  const read = (name, soft, atWorld) => (q, wide) => {
    const [l, t] = level(wide);
    if (l === 0) return R.worldAt(atWorld, q);
    let v = 0; const list = say(l, q); const calm = wide > S[l] * 1.3;
    for (const [p, x, y, k] of list) v += k * G.read(p[calm ? soft : name], R.N, x, y);
    if (t < 1) { let was = 0; if (l === 1) was = R.worldAt(atWorld, q); else for (const [p, x, y, k] of R.sayAt(l - 1, q)) was += k * G.read(p[soft], R.N, x, y); v = was + (v - was) * t; }
    return v;
  };
  // The coarse net's slope, once.
  const W = R.world; const steep = new Float32Array(W.h.length); for (let c = 0; c < W.h.length; c += 1) { const r = W.rec[c]; steep[c] = r < 0 ? 0 : Math.abs(W.h[c] - W.h[r]) / S[0]; }
  const h = read('h', 'soft', W.h), slope = read('slope', 'slope', steep);
  const line = (name) => (q, wide) => { const [l, t] = level(wide); if (l === 0) return -1; const use = t < 0.5 && l > 1 ? l - 1 : l; let v = 0; for (const [p, x, y, k] of say(use, q)) v += k * G.read(p[use < l ? 'great' : name], R.N, x, y); return v * S[use] * 0.8; };
  const cover = (q, wide) => { const [l, t] = level(wide); const use = l === 0 ? 1 : t < 0.5 && l > 1 ? l - 1 : l; let best = null, most = -1; for (const s of say(use, q)) if (s[3] > most) { most = s[3]; best = s; } const [p, x, y] = best; return p.cover[Math.round(clamp(y, 0, R.N - 1)) * R.N + Math.round(clamp(x, 0, R.N - 1))]; };
  return {
    N: 2, half: 1, c: [0, 0, 0], e: [1, 0, 0], n: [0, 1, 0], h, slope, wet: (q, wide) => (h(q, wide) <= 0 ? 1 : 0), deep: (q, wide) => Math.max(0, -h(q, wide)),
    inks: INK.map((k) => ({ ...k, m: null })), round: { cover },
    lines: [{ fields: [line('line'), line('great')], from: [0, S[3] * 1.6], ink: { kind: 2, v: 2.8, white: 0.12 }, dip: 1, least: 0.9 }],
    water: { shallow: { kind: 2, v: 2.6, white: 0.08 }, deep: { kind: 1, v: 0.8 }, step: 0.09 }, sheet: 0.1, crag: 0.85, high: 1.2, rake: 0.55, apart: 11, rim: 0.6,
  };
}
module.exports = { roundLive };

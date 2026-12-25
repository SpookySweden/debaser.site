// THE VALLEY'S PAGE: a helper. Each has the same land before it (one memory, where the browser allows it) and answers what it is asked: a square of ground, a list of stones or tufts, a field. Whoever asks first, the answer is the same.
const makeLand = require('../land.cjs'), { lists } = require('./lists.cjs'), fields = require('./fields.cjs'), KN = require('../worlds.cjs');
let land = null, G = null, tones = null;
const buffers = (o, out = []) => { if (o instanceof ArrayBuffer) out.push(o); else if (ArrayBuffer.isView(o)) { if (o.buffer instanceof ArrayBuffer) out.push(o.buffer); } else if (o && typeof o === 'object') for (const v of Object.values(o)) buffers(v, out); return out; };
// ---- Hands: one helper goes on with the ground that is being dug; the others are told what has become of it.
let plots = [], hands = null; const HM = require('../matter.cjs'); let making = null;
/** Several plots as one: whoever holds a place answers for it. */
const all = { has: (x, y) => { for (const p of plots) if (p.has(x, y)) { all.p = p; return true; } return false; }, p: null, ground: (x, y, o) => { const r = all.p.ground(x, y, o); land.M.dug = all; return r; }, matter: (x, y, o) => { all.has(x, y); const r = all.p.matter(x, y, o); land.M.dug = all; return r; }, damp: (x, y, z) => plots.reduce((m, p) => Math.max(m, p.damp(x, y, z)), 0), turf: (x, y) => plots.reduce((m, p) => Math.max(m, p.turf(x, y)), 0), depth: (x, y) => plots.reduce((m, p) => Math.max(m, p.depth(x, y)), 0) };
function face(m) { const v = []; let c = []; m.face((x, y, z, o, s, n, fall, deep, mud) => { c[o / 6] = [x, y, z, s, n, fall, Math.max(0.02, deep), mud, 0, 0]; return true; }, () => { for (const p of c) v.push(...p); }); return Float32Array.from(v); }
const DO = {
  make: async ({ seed, place }) => { const L = require('../quick/make.cjs').make(seed, (what) => self.postMessage({ say: what }), KN.world(KN.PLACES[place])); return { L }; },
  /** A plot (`spec`) of ground to be dug, known to all by its number. */
  plot: ({ no, spec }) => { land.M.dug = null; plots[no] = HM(land, spec); land.M.dug = all; return {}; },
  /** Its orders, and on with it to such a time of its own; what changed since, and where. */
  till: ({ no, t, orders }) => { const m = plots[no], was = m.give(); for (const o of orders) m.orders.push(o); land.M.dug = null; m.till(t); land.M.dug = all; const now = m.give(); let [i0, j0, i1, j1] = [1e9, 1e9, -1, -1]; for (let k = 0; k < now.firm.length; k += 1) if (Math.abs(now.firm[k] - was.firm[k]) > 1e-4 || Math.abs(now.loose[k] - was.loose[k]) > 1e-4 || Math.abs(now.damp[k] - was.damp[k]) > 0.03) { const i = k % m.NU, j = (k / m.NU) | 0; if (i < i0) i0 = i; if (i > i1) i1 = i; if (j < j0) j0 = j; if (j > j1) j1 = j; }
    const P = i1 < 0 ? null : [[i0, j0], [i1, j0], [i0, j1], [i1, j1]].map(([i, j]) => m.place(m.U0 + i * 0.2, m.V0 + j * 0.2)); return { state: now, box: P && [Math.min(...P.map((p) => p[0])) - 0.5, Math.min(...P.map((p) => p[1])) - 0.5, Math.max(...P.map((p) => p[0])) + 0.5, Math.max(...P.map((p) => p[1])) + 0.5], face: face(m), sums: m.sums() }; },
  take: ({ no, state }) => { plots[no].take(state); return {}; },
  land: ({ L }) => { land = makeLand(L); G = lists(land); return {}; },
  tile: ({ a }) => G.tile(...a), stones: ({ a }) => G.stones(...a), wall: ({ a }) => G.wall(...a), rolled: ({ a }) => G.rolled(...a), tufts: ({ a }) => G.tufts(...a),
  water: () => G.water(), trees: ({ a }) => G.trees(...a), stand: () => ({ S: require('../trees.cjs').stand(land) }), standing: ({ S }) => { land.trees = S; return {}; },
  carved: () => ({ Z: land.carved() }), columns: () => fields.columns(land),
  tone: () => { tones = fields.tone(land); return { near: tones.near.slice(), far: tones.far.slice() }; },
  sun: ({ sun }) => { tones ??= fields.tone(land); const s = fields.shadows(land, sun); return { near: s.near, far: s.far, back: fields.bounce(land, sun, tones, s) }; },
};
self.onmessage = async ({ data }) => { try { const t0 = performance.now(), got = await DO[data.kind](data); got.ms = performance.now() - t0; self.postMessage({ id: data.id, got }, [...new Set(buffers(got))]); } catch (e) { self.postMessage({ id: data.id, bad: `${data.kind}: ${e.stack}` }); } };

// THE VALLEY'S PAGE: a helper. Each has the same land before it (one memory, where the browser allows it) and answers what it is asked: a square of ground, a list of stones or tufts, a field. Whoever asks first, the answer is the same.
const makeLand = require('../land.cjs'), { lists } = require('./lists.cjs'), fields = require('./fields.cjs');
let land = null, G = null, tones = null;
const buffers = (o, out = []) => { if (o instanceof ArrayBuffer) out.push(o); else if (ArrayBuffer.isView(o)) { if (o.buffer instanceof ArrayBuffer) out.push(o.buffer); } else if (o && typeof o === 'object') for (const v of Object.values(o)) buffers(v, out); return out; };
const DO = {
  land: ({ L }) => { land = makeLand(L); G = lists(land); return {}; },
  tile: ({ a }) => G.tile(...a), stones: ({ a }) => G.stones(...a), wall: ({ a }) => G.wall(...a), rolled: ({ a }) => G.rolled(...a), tufts: ({ a }) => G.tufts(...a),
  water: () => G.water(),
  carved: () => ({ Z: land.carved() }), columns: () => fields.columns(land),
  tone: () => { tones = fields.tone(land); return { near: tones.near.slice(), far: tones.far.slice() }; },
  sun: ({ sun }) => { tones ??= fields.tone(land); const s = fields.shadows(land, sun); return { near: s.near, far: s.far, back: fields.bounce(land, sun, tones, s) }; },
};
self.onmessage = async ({ data }) => { try { const t0 = performance.now(), got = await DO[data.kind](data); got.ms = performance.now() - t0; self.postMessage({ id: data.id, got }, [...new Set(buffers(got))]); } catch (e) { self.postMessage({ id: data.id, bad: `${data.kind}: ${e.stack}` }); } };

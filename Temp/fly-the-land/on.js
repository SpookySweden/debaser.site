// The check's worker with the key: the site's own thread file over the prepared world (Temp/check-fly-the-land.cjs, Temp/fly-the-land/see.cjs). It is asked one thing at a time and answers.
self.process = { env: { NODE_ENV: 'production' } };
const tell = self.postMessage.bind(self), out = { failed: [], words: [] }, own = self.onmessage; let canvas = null, land = null, dt = 0, drawn = 0; void own;
self.postMessage = (m) => { if (m.type === 'failed') out.failed.push(m.message); if (m.type === 'land') out.words.push(m.words); if (m.type === 'drawn') drawn += 1; };
let behind = null, kinds = []; /* (the page's picture as it is handed to the card: its sky alone; and what became of each) */
const first = await new Promise((yes) => { self.onmessage = (e) => yes(e.data); }); canvas = first.canvas;
const cards = [], get = OffscreenCanvas.prototype.getContext; OffscreenCanvas.prototype.getContext = function (k, o) { const g = get.call(this, k, o); if (k === 'webgl2' && g && !cards.includes(g)) cards.push(g); return g; };
await import('./backdrops/backdrop.worker.js'); const thread = self.onmessage, send = (m) => thread({ data: m });
const { parseValues } = await import('./backdrops/knobs.js'), { CYCLICAL_DEF } = await import('./backdrops/cyclical/def.js'), { DYES, pixelFromHex } = await import('./backdrops/engine.js'), themes = await import('./ui/themes.js'), S = await import('./backdrops/fly-the-land.js');
const palette = {}; for (const [n, hex] of Object.entries(themes.DYES)) { const name = n.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`); if (DYES.includes(name)) palette[name] = pixelFromHex(hex); }
const rest = (ms) => new Promise((r) => setTimeout(r, ms)), cells = () => canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
send({ type: 'init', engine: 'cyclical', canvas, w: first.w, h: first.h, values: parseValues(CYCLICAL_DEF, {}), solids: [], palette, ground: 0, ...(first.land ? { land: first.land } : {}) });
const step = (n = 1) => send({ type: 'step', steps: n, pointer: { x: first.w / 2, y: first.h * 0.55, down: false }, meters: false });
const seen = async () => (land ??= first.land ? (await import('./backdrops/fly-the-land-on.js')).SEEN : null), R = 6371000;
const say = async () => { const s = await seen(); return { ...out, land: s?.land ?? false, pictures: s?.pictures ?? 0, up: s?.eye?.up ?? null, drawn, waiting: s?.round?.told.waiting ?? null, faces: s?.round?.told.faces ?? 0, near: s?.round?.near ? { ...s.round.near.told } : null, missing: s?.round?.missing.length ?? 0, alive: S.LAND.hand !== null }; };
const DO = {
  /** Until the land is in the picture. */ async ready({ most = 60000, things = false }) { const t = performance.now(); let s = await seen(); while (performance.now() - t < most) { step(); await rest(1); if (s === null || s.failed !== null) break; if (s.land && (!things || s.round?.near)) break; } return say(); },
  async steps({ n = 1, each = 1, act = null, hold = null }) { const s = await seen(); if (s && hold !== null) s.dt = hold; for (let k = 0; k < n; k += 1) { if (act) send({ type: 'action', name: act }); step(each); await rest(0); } return say(); },
  /** The camera put at a height over the landing (or `aside` metres on), at rest. */ async at({ up, turn = 0 }) { const s = await seen(), c = s.camera; c.lh = c.lhAim = Math.log(up / R); c.lhVel = 0; if (turn) { const [g, t] = [c.g, c.t], x = [g[1] * t[2] - g[2] * t[1], g[2] * t[0] - g[0] * t[2], g[0] * t[1] - g[1] * t[0]]; for (let k = 0; k < 3; k += 1) c.t[k] = c.tAim[k] = t[k] * Math.cos(turn) + x[k] * Math.sin(turn); } c.gVel.fill(0); c.tVel.fill(0); step(); return say(); },
  async whole({ most = 400, after = 0 }) { const s = await seen(); s.dt = 0.1; let still = 0, k = 0; for (; k < most && still < 6; k += 1) { step(); await rest(0); still = s.round.told.waiting === 0 && s.round.told.made === 0 && s.round.drawn.every((d) => d.node.risen >= 1) ? still + 1 : 0; } for (let q = 0; q < after; q += 1) { step(); await rest(0); } /* (a cell moves by 8 steps of 255 a picture at the most while the eye is still: what came last takes some dozens to be all there) */ return { ...(await say()), turns: k }; },
  /** From now on each picture's sky is kept, and its cells with nothing of the page's in them counted. */ async watch() { const h = S.LAND.hand, own = h.show; h.show = (c, i) => { behind = i.data.slice(); const r = own(c, i); kinds.push(r); return r; }; kinds = []; return true; },
  /** What of the near things is drawn (to take a difference apart). */ async near(m) { const n = (await seen()).round.near; if (m.shadows !== undefined) n.shadows = m.shadows; if (m.anew) n.shade = null; if (m.shows) Object.assign(n.shows, m.shows); return true; },
  async behind() { return { px: behind, w: first.w, h: first.h }; },
  async kinds() { const k = kinds; kinds = []; return k; },
  async cells() { return { px: cells(), w: canvas.width, h: canvas.height }; },
  async eye() { const s = await seen(); return JSON.parse(JSON.stringify({ eye: s.eye, look: { ...s.look, ink: [...s.look.ink], grown: [...s.look.grown], matters: [...s.look.matters] } })); },
  async lose() { cards.at(-1).getExtension('WEBGL_lose_context').loseContext(); await rest(20); return say(); },
  async say() { return say(); },
};
self.onmessage = async (e) => { try { tell({ id: e.data.id, got: await DO[e.data.do](e.data) }); } catch (x) { tell({ id: e.data.id, wrong: String(x?.stack ?? x), out }); } };
tell({ id: 0, got: true });

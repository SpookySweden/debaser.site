// The check's worker: the site's own thread file, played the page's messages (Temp/check-fly-the-land.cjs).
const job = await new Promise((yes) => { self.onmessage = (e) => yes(e.data); });
self.process = { env: { NODE_ENV: 'production' } };
const tell = self.postMessage.bind(self), out = { threads: 0, failed: [], words: [], hand: false }; const Own = self.Worker; self.Worker = class extends Own { constructor(...a) { super(...a); out.threads += 1; } };
let answered = null; self.postMessage = (m) => { if (m.type === 'failed') out.failed.push(m.message); if (m.type === 'land') out.words.push(m.words); if (m.type === 'drawn') answered?.(); };
await import('./backdrops/backdrop.worker.js'); const send = (m) => self.onmessage({ data: m });
const { parseValues } = await import('./backdrops/knobs.js'), { CYCLICAL_DEF } = await import('./backdrops/cyclical/def.js'), { DYES, pixelFromHex } = await import('./backdrops/engine.js'), themes = await import('./ui/themes.js');
const palette = {}; for (const [n, hex] of Object.entries(themes.DYES)) { const name = n.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`); if (DYES.includes(name)) palette[name] = pixelFromHex(hex); }
const rest = (ms) => new Promise((r) => setTimeout(r, ms));
send({ type: 'init', engine: 'cyclical', canvas: job.canvas, w: job.w, h: job.h, values: parseValues(CYCLICAL_DEF, {}), solids: [], palette, ground: 0, ...(job.land ? { land: job.land } : {}) });
for (let k = 0; k < job.steps; k += 1) { send({ type: 'step', steps: 1, pointer: null, meters: false }); await rest(5); }
out.hand = ((await import('./backdrops/fly-the-land.js').catch(() => null))?.LAND.hand ?? null) !== null;
tell({ done: out });

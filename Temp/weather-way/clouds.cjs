// The clouds on the bench's stage: the maps are made here, with the site's own `cloudAt`, as a helper would make them, and handed to the page. `withClouds(S, clock)`, `skyFor(clock)`, `mapsFor(eye, clock)`.
const fs = require('node:fs'), path = require('node:path'), A = require('./weather.cjs'), W = require('../round-ground/world.cjs'), K = A.load(path.join(A.SF, 'terrain/round/clouds.ts')), D = A.load(path.join(A.SF, 'terrain/round/cloud-words.ts'));
const P = A.planetOf(W.WORLD), detail = A.T.detailOf(P.world), broad = () => [0, 1, 2, 3, 4, 5].map((f) => W.one(`0/${f}/0/0`).h), DRIFT = 0.004;
const skyFor = (clock, sun) => ({ grid: A.gridAt(P, clock), detail, sunLon: Math.atan2(sun[2], sun[0]), drift: clock * DRIFT });
const b64 = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64'); let picture = null;
/** Clouds for the page of a stage: its class there, its maps from here. `sky` as skyFor gives it. */
async function withClouds(S, sky) {
  picture ??= K.lumps(); const B = broad(); S.sky = sky; if (!S.helped) { S.helped = true; await S.page.exposeFunction('cloudHelp', (layer, middle) => { const t = Date.now(), m = K.makeMap(A.T.cloudAt, { layer, middle, sky: S.sky, seed: P.world.seed, broad: B }); S.mapMs = Math.max(S.mapMs ?? 0, Date.now() - t); return { ...m, map: b64(m.map) }; });
    await S.page.evaluate((lump) => { const f = (t) => { const b = unpacked(t); return new Float32Array(b.buffer); }; round.sky = new ROUND.Clouds(0, [], async (j) => { const m = await cloudHelp(j.layer, j.middle); return { ...m, map: f(m.map) }; }, unpacked(lump)); }, b64(picture)); }
  await S.page.evaluate(([sunLon, drift]) => { round.sky.tell({ grid: {}, detail: null, sunLon, drift }); }, [sky.sunLon, sky.drift]);
}
/** All maps there for an eye. */
const settle = (S, eye) => S.page.evaluate(async (e) => { for (let k = 0; k < 400; k += 1) { round.sky.prepare(gl, e); if (round.sky.waiting === 0) return k; await new Promise((ok) => setTimeout(ok, 10)); } throw new Error('maps never came'); }, eye);
module.exports = { withClouds, settle, skyFor, broad, P, A, K, D, W, detail, DRIFT };

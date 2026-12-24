// The site's own ground, loaded in Node for the hand's tools, faults planted in memory (as Temp/terrain-readable/lib.cjs loads it, but by this folder alone: the laptop runs these).
const path = require('node:path');
const { load: loadHand, SF, TERRAIN, ROOT } = require('./lib.cjs');
/** `plants`: [file under terrain/, find, put]. */
function load({ plants = [] } = {}) {
  const H = loadHand({ plants, late: true }), get = H.of, t = (n) => get(path.join(TERRAIN, n));
  const L = { get, H, T: t('index.ts'), G: t('globe.ts'), TL: t('tiles.ts'), FIN: t('finish.ts'), R: t('rivers.ts'), Bo: get(path.join(SF, 'bodies.ts')), U: get(path.join(SF, 'universe.ts')), C: get(path.join(SF, 'climate.ts')), Air: t('sunair.ts'), E: get(path.join(ROOT, 'app/lib/backdrops/engine.ts')), themes: get(path.join(ROOT, 'app/lib/ui/themes.ts')), dyes: get(path.join(SF, 'draw-marks.ts')) };
  // (The readable ground and its evening sky, switched off for visitors: the hand is judged on them.)
  L.FIN.READ.on = true; if (L.Air.EVENING !== undefined) L.Air.EVENING.on = true;
  L.TL.bakeHand.start = null;
  L.systems = L.U.makeUniverse();
  H.planted();
  return L;
}
/** The dyes a background is handed. */
function paletteOf(L, white = true) {
  const p = {};
  for (const [name, hex] of Object.entries(L.themes.DYES)) { const n = name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`); if (L.E.DYES.includes(n) && (white || (n !== 'white' && n !== 'black'))) p[n] = L.E.pixelFromHex(hex); }
  return p;
}
/** The nth world of a kind with its system and planet, round its own sun. */
function worldOf(L, kind, nth = 0) {
  let left = nth; const all = L.Bo.makeBodies(L.systems);
  for (let k = 0; k < all.length; k += 1) for (const b of all[k].bodies) {
    if (b.kind === 'gas' || b.kind === 'anomaly' || b.moon !== -1 || b.planet < 0) continue;
    const w = L.T.makeWorld(b, all[k].suns[0]); if (w.kind !== kind || left-- > 0) continue;
    return { w, body: b, system: k, planet: b.planet, sun: all[k].suns[0] };
  }
  throw new Error(`no ${kind} world ${nth}`);
}
const fine = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** A place to look at: low land on this world, high ground before it (the best of 600 points). */
function placeOf(L, w) {
  const pts = L.T.fibonacci(600); let best = null, top = -Infinity;
  for (let n = 0; n < 600; n += 1) {
    const g = [pts[n * 3], pts[n * 3 + 1], pts[n * 3 + 2]]; if (Math.abs(g[1]) > 0.75) continue;
    const h = L.T.sample(w, ...g, 0.01, false); if (h < 0.02 || h > 0.3) continue;
    const east = fine(cross([0, 1, 0], g)), north = cross(g, east);
    for (let a = 0; a < 8; a += 1) {
      const t = east.map((v, i) => v * Math.cos((a * Math.PI) / 4) + north[i] * Math.sin((a * Math.PI) / 4)); let sea = 0, high = 0;
      for (let s = 1; s <= 8; s += 1) { const q = L.T.sample(w, ...fine(g.map((v, i) => v + t[i] * s * 0.02)), 0.01, false); if (q < 0) sea += 1; if (q > high) high = q; }
      const mark = Math.min(high, 0.9) + (w.hasSea ? Math.min(sea, 2) * 0.12 : 0) - (sea > 4 ? 1 : 0); if (mark > top) { top = mark; best = { g, t }; }
    }
  }
  return best;
}
module.exports = { load, paletteOf, worldOf, placeOf, TERRAIN };

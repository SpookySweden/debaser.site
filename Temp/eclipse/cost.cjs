// WHAT A SHADOW COSTS A PICTURE: one world from orbit and from the ground at his window's size (600 x 323 cells), by turns with a moon before its sun and without.
//   node Temp/eclipse/cost.cjs
const { load, fly } = require('../terrain-readable/lib.cjs'), { picked } = require('../by-sun/worlds.cjs'), L = load(), E = L.get('eclipse.ts'), id = picked(L, 'temperate')[2].id, unit = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); }; L.FIN.READ.on = false;
for (const [name, conf] of [['orbit', { away: 2.1 }], ['the ground', { away: 1.006, user: 0.35 }]]) {
  const draw = L.T.terrainDraw, ms = [[], []]; let n = 0;
  L.T.terrainDraw = (ts, w, px, W, H, v) => { const shade = n % 2 === 1, t = process.hrtime.bigint(), r = draw(ts, w, px, W, H, shade ? v : { ...v, eclipse: undefined }); ms[n % 2].push(Number(process.hrtime.bigint() - t) / 1e6); n += 1; return r; };
  fly(L, { id, path: 'still', frames: 240, W: 600, H: 323, ...conf, eclipse: ({ sun, eye }) => { const d = unit(sun), from = name === 'orbit' ? unit(eye) : eye, u = unit(d.map((v, k) => v * 700 - from[k])); return E.falls([{ x: d[0] * 700, y: d[1] * 700, z: d[2] * 700, r: 3, share: 1, before: [{ x: from[0] + u[0] * 62, y: from[1] + u[1] * 62, z: from[2] + u[2] * 62, r: 0.275 }] }]); } }, () => {});
  L.T.terrainDraw = draw; const mid = (l, q) => l.slice(-110).sort((a, b) => a - b)[Math.floor(109 * q)]; console.log(`${name}: without ${mid(ms[0], 0.5).toFixed(1)} ms a picture (one in twenty over ${mid(ms[0], 0.95).toFixed(1)}), with a shadow on it ${mid(ms[1], 0.5).toFixed(1)} (${mid(ms[1], 0.95).toFixed(1)})`);
}

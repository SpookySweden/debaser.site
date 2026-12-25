// Stills, today over the law, at his 600 x 323: node Temp/dunes/still.cjs out.png '{"kind":"desert","nth":0,"dir":-1,"away":[1.3,1.03,1.006,1.0025],"sun":0.25}'
const B = require('./lib.cjs'); const { find } = require('./places.cjs'); const sharp = require('sharp');
const c = { kind: 'desert', nth: 0, away: [1.3, 1.03, 1.006, 1.0025], sun: 0.25, W: 600, H: 323, pick: 0, clouds: false, sides: [false, true], ...JSON.parse(process.argv[3] ?? '{}') };
(async () => {
  const L = B.load(); L.FIN.READ.on = c.read === true; const w = B.worldsOf(L, c.kind, c.nth + 1)[c.nth]; const at = c.g ? { g: c.g, t: c.t } : find(L, w, { ...c, many: c.pick + 1 })[c.pick];
  console.log(process.argv[2], JSON.stringify({ kind: c.kind, nth: c.nth, g: at.g.map((v) => +v.toFixed(5)), t: at.t.map((v) => +v.toFixed(5)), share: at.share, sea: at.sea })); const { rgb } = require('../terrain-readable/film.cjs'); const parts = [];
  for (const [row, on] of c.sides.entries()) { L.LIFE.GROWN.dunes = on; for (const [col, away] of c.away.entries()) { let px; B.fly(L, { kind: c.kind, nth: c.nth, path: 'still', frames: 1, W: c.W, H: c.H, away, over: { g: at.g, t: at.t }, sunHigh: c.sun, clouds: c.clouds }, (f) => { px = f.px.slice(); }); parts.push({ input: rgb(px, c.W, c.H, 1), raw: { width: c.W, height: c.H, channels: 3 }, ...(c.beside ? { left: row * (c.W + 6), top: col * (c.H + 6) } : { left: (col % 2) * (c.W + 6), top: (row * Math.ceil(c.away.length / 2) + (col >> 1)) * (c.H + 6) }) }); } }
  await sharp({ create: { width: (c.beside ? c.sides.length : Math.min(2, c.away.length)) * (c.W + 6) - 6, height: (c.beside ? c.away.length : c.sides.length * Math.ceil(c.away.length / 2)) * (c.H + 6) - 6, channels: 3, background: '#f0f' } }).composite(parts).png().toFile(process.argv[2]);
})();

// THE MOMENT THE AIR COMES over a ball already seen (by the wheel): pictures one after another as today's ball goes over into the new one, rolling in meanwhile. node Temp/gas-air/over.cjs <out.png> [zoom 0.4]
const P = require('../gas-way/page.cjs'), { K, world, WAY } = P, [out, zoom = '0.4'] = process.argv.slice(2), [W, H] = [600, 323];
setTimeout(() => process.exit(3), 100_000).unref();
(async () => {
  WAY.GAS_WAY.on = true; const w = P.open(W, H), state = world.follow(w, 7, 3); state.visit.zoom = +zoom; for (let n = 0; n < 60; n += 1) { world.run(w, state, 1); P.draw(w, state); }
  P.ready(state, 7, 3); const files = []; let last = null;
  for (let n = 0; n < 62; n += 1) { if (n % 12 === 0) P.act(w, state, 'zoom-in'); world.run(w, state, 1); const px = P.draw(w, state); let d = 0; if (last) for (let i = 0; i < px.length; i += 1) d += Math.abs((px[i] & 255) - (last[i] & 255)) / px.length; last = px; process.stdout.write(`${d.toFixed(1)} `); if ([2, 14, 28, 29, 30, 40, 52, 61].includes(n)) { const f = `${out}.${files.length}.png`; await K.png(px, W, H, f); files.push(f); } }
  await K.sharp({ create: { width: 1208, height: 331 * 4, channels: 3, background: '#111' } }).composite(files.map((f, i) => ({ input: f, left: (i % 2) * 608, top: (i >> 1) * 331 }))).png().toFile(out); files.forEach((f) => require('node:fs').unlinkSync(f)); console.log(); process.exit(0);
})();

// Stills of one world at given heights: node try.cjs out.png seed turn kind lat at heights...
setTimeout(() => process.exit(3), 100_000).unref();
const K = require('./kit.cjs');
(async () => {
  const [out, seed, turn, kind, lat, at, ...hs] = process.argv.slice(2);
  const files = [];
  for (const [i, ht] of hs.entries()) { const t = performance.now(); const s = K.still(600, 323, { seed: +seed, turn: +turn, kind, lat: +lat, at: K.atLon(+lat, +at) }, +ht); const first = performance.now() - t; const f = `${out}.${i}.png`; await K.png(s.px, 600, 323, f, 1); files.push(f); console.log(ht, `first ${first.toFixed(0)} ms, then ${s.ms().toFixed(1)} ms, ${K.D.DONE.looks} looks, level ${K.D.DONE.fine.toFixed(2)}`); }
  await K.sharp({ create: { width: 1208, height: 331 * Math.ceil(files.length / 2), channels: 3, background: '#111' } }).composite(files.map((f, i) => ({ input: f, left: (i % 2) * 608, top: (i >> 1) * 331 }))).png().toFile(out);
})();

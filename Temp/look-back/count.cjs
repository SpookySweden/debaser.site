/*
 * LOOK BACK, the count before any picture: of the specks behind the map, how many shine by the law at each minute, against how many the night sky's own rule shows.
 *   node Temp/look-back/count.cjs [seeds] [cycles]     pure sums, some seconds
 */
const path = require('node:path');
const { loader } = require('../SPLIT-OMEGA/same-sky.cjs');
const L = loader(path.join(__dirname, '..', '..'));
const [K, R, N, S] = ['cyclical/looking-back.ts', 'cyclical/rails.ts', 'cyclical/nightmap.ts', 'starfieldplus/universe.ts'].map(L.of);
const [seeds, cycles] = [Number(process.argv[2] ?? 4), Number(process.argv[3] ?? 3)];
console.log(`today ${(K.TODAY_YEARS / 1e9).toFixed(3)} billion years, one sees ${(K.roadAt(K.TODAY_YEARS) / 1e9).toFixed(2)} billion ly`);
const minutes = [15.3, 16, 16.8, 17, 18, 19, 21, 23.2, 27, 32, 36, 42, 48];
console.log('cycle seed  all  ' + minutes.map((m) => m.toFixed(1).padStart(9)).join('') + '   (lit by the law, not past the last red / today\'s rule)');
for (let n = 0; n < cycles; n += 1) {
  const cycle = R.makeCycle(R.CYCLICAL_SEED, 500 + n, 'high');
  const lives = R.patchRailsOf(cycle);
  if (n === 0) { const never = lives.ignite.reduce((c, v) => c + (v < 1 ? 0 : 1), 0); console.log(`${lives.ignite.length} galaxies on the map, ${never} never light`); }
  for (let s = 0; s < seeds; s += 1) {
    const list = K.behindOf(cycle, 1000 + s * 77);
    console.log(`${500 + n}   ${1000 + s * 77}  ${list.length}  ` + minutes.map((m) => {
      const f = m / 60, share = 0.16 * N.shareAlight(cycle, f);
      let [law, was] = [0, 0];
      for (const b of list) { const then = K.thenOf(f, b.off); if (then !== null && N.alight(lives, b.patch, then) > 0.05 && K.redOf(f, then) < 5.8) law += 1; if (b.rank < share) was += 1; }
      return `${law}/${was}`.padStart(9);
    }).join(''));
  }
}
const off = K.behindOf(R.makeCycle(R.CYCLICAL_SEED, 500, 'high'), 1000).map((b) => b.off / 1e9).sort((a, b) => a - b);
console.log('off, a tenth, half, nine tenths, the last:', [0.1, 0.5, 0.9, 0.999].map((q) => off[Math.floor(q * off.length)].toFixed(1)).join(', '));

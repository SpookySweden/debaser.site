// node pick.cjs <out.png> <z>: the middle of the screen round each vault, its glimpse lined up, to pick one for the drag.
const { sky, blow, D, sharp } = require('./kit.cjs');
const [out, z] = process.argv.slice(2);
(async () => {
  D.DARK.look = 'unseen';
  const s = sky({ f: 0.4, still: true });
  s.draw();
  const tiles = [];
  const vs = D.vaultsOf(s.state.cycle);
  for (let i = 0; i < vs.length; i += 1) {
    const at = D.vaultAt(vs[i], s.state.cycle, s.state.rails);
    let best = null;
    for (let dx = -140; dx <= 140; dx += 1) {
      const want = Math.abs(D.offLine(vs[i], 320 + dx, 180, 640, 360));
      if (best === null || want < best.want) best = { want, dx };
    }
    console.log(i, best);
    s.look({ x: at.x - best.dx / (720 * Number(z)), y: at.y, z: Number(z) });
    s.draw();
    const b = blow(s.pixels, 640, 160, 90, 320, 180, 2);
    tiles.push({ input: b.data, raw: { width: b.w, height: b.h, channels: 3 }, left: (i % 3) * 644, top: Math.floor(i / 3) * 364 });
  }
  await sharp({ create: { width: 1928, height: 1092, channels: 3, background: '#888' } }).composite(tiles).png().toFile(out);
})();

// node vaults.cjs <out.png> <look> <z>: every vault close up, each on its glimpse's line (top) and off it (below).
const { sky, blow, D, sharp } = require('./kit.cjs');
const [out, look, z] = process.argv.slice(2);
(async () => {
  D.DARK.look = look;
  const s = sky({ f: 0.4, still: true });
  s.draw();
  const tiles = [];
  // Those still asleep, ten of them.
  const vs = D.vaultsOf(s.state.cycle).filter((v) => v.wakes < 0).slice(0, 10);
  for (let i = 0; i < vs.length; i += 1) {
    for (const row of [0, 1]) {
      const at = D.vaultAt(vs[i], s.state.cycle, s.state.rails);
      const Z = Number(z);
      // Find the camera that puts it on (or off) its line.
      let best = null;
      for (let dx = -60; dx <= 60; dx += 1) {
        const off = Math.abs(D.offLine(vs[i], 320 + dx, 180, 640, 360));
        const want = row === 0 ? off : Math.abs(off - 45);
        if (best === null || want < best.want) best = { want, dx };
      }
      s.look({ x: at.x - best.dx / (720 * Z), y: at.y, z: Z });
      s.draw();
      const b = blow(s.pixels, 640, 320 + best.dx - 64, 180 - 50, 128, 100, 3);
      tiles.push({ input: b.data, raw: { width: b.w, height: b.h, channels: 3 }, left: (i % 5) * 390, top: Math.floor(i / 5) * 612 + row * 303 });
    }
  }
  await sharp({ create: { width: 1950, height: 1220, channels: 3, background: '#888' } }).composite(tiles).png().toFile(out);
})();

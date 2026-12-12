// node reel.cjs <out.png> <f,f,f,...> [z]: full-screen frames at those points, half size, three across.
const { sky, blow, D, sharp } = require('./kit.cjs');
const [out, list, z] = process.argv.slice(2);
(async () => {
  D.DARK.look = 'unseen';
  const fs = list.split(',').map(Number);
  const tiles = [];
  for (let i = 0; i < fs.length; i += 1) {
    const s = sky({ f: fs[i], cam: z ? { x: 0.5, y: 0.25, z: Number(z) } : null });
    const t = Date.now();
    s.draw();
    const t1 = Date.now();
    s.draw();
    console.log(fs[i], 'first', t1 - t, 'ms, then', Date.now() - t1);
    const b = blow(s.pixels, 640, 0, 0, 640, 360, 1);
    tiles.push({ input: b.data, raw: { width: b.w, height: b.h, channels: 3 }, left: (i % 3) * 644, top: Math.floor(i / 3) * 364 });
  }
  await sharp({ create: { width: 1928, height: Math.ceil(fs.length / 3) * 364, channels: 3, background: '#888' } }).composite(tiles).png().toFile(out);
})();

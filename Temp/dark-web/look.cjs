// node look.cjs <out> <f,x,y,z> ...: before and after, side by side, a row a view (z 'wide': all the way out).
const { sky, sheet, PICS, load } = require('./kit.cjs');
const L = load('cyclical/darkweb.js');
const path = require('node:path');
const { spreadAt } = load('cyclical/cosmology.js');
const [out, ...views] = process.argv.slice(2);
(async () => {
  const frames = [];
  for (const v of views) {
    const [f, x, y, z] = v.split(',');
    const cam = { x: Number(x || 0.5), y: Number(y || 0.25), z: z === 'wide' || !z ? 1 / spreadAt(Number(f)) : Number(z) };
    for (const look of ['unseen', 'layer']) {
      L.SIGNS.bent = look === 'layer';
      const s = sky({ f: Number(f), cam });
      for (let i = 0; i < 3; i += 1) s.draw();
      frames.push({ words: `${look} f ${f} z ${cam.z.toFixed(2)}`, pixels: s.pixels.slice() });
    }
  }
  await sheet(path.join(PICS, out), frames, 2);
})();

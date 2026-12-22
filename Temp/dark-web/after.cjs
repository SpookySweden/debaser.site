// node after.cjs <out> <cols> <k> <f,x,y,z[,x0,y0,cw,ch]> ...: the new look alone.
const { sky, sheet, PICS, load, D, W, H } = require('./kit.cjs');
const path = require('node:path');
const { spreadAt } = load('cyclical/cosmology.js');
const [out, cols, k, ...views] = process.argv.slice(2);
const N = process.env.LOOK || 'layer';
if (process.env.BODY) load('cyclical/darkweb.js').BODY.look = process.env.BODY;
(async () => {
  const frames = [];
  for (const v of views) {
    const [f, x, y, z, x0, y0, cw, ch] = v.split(',');
    const cam = { x: Number(x || 0.5), y: Number(y || 0.25), z: z === 'wide' || !z ? 1 / spreadAt(Number(f)) : Number(z) };
    D.DARK.look = N;
    const s = sky({ f: Number(f), cam });
    for (let i = 0; i < 3; i += 1) s.draw();
    frames.push({ words: `${N} f ${f} at ${cam.x},${cam.y} z ${cam.z.toFixed(2)}`, pixels: s.pixels.slice(), k: Number(k), x: Number(x0 || 0), y: Number(y0 || 0), cw: Number(cw || W), ch: Number(ch || H) });
  }
  await sheet(path.join(PICS, out), frames, Number(cols));
})();

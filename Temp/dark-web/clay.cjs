// node clay.cjs <out.png> <f[,x,y,z]> ...: without the clay and with it, side by side, a row a view (no z: all the way out). SIZE=400x225: the cells of the screen (DOT SIZE 6).
const { sky, sheet, PICS, load } = require('./kit.cjs');
const { SIGNS } = load('cyclical/darkweb.js');
const path = require('node:path');
const { spreadAt } = load('cyclical/cosmology.js');
const [out, ...views] = process.argv.slice(2);
const [w, h] = (process.env.SIZE || '600x337').split('x').map(Number);
const clock = (f) => `${Math.floor(f * 60)}:${String(Math.floor((f * 3600) % 60)).padStart(2, '0')} of the hour`;
const frames = [];
for (const v of views) {
  const [f, x, y, z] = v.split(',').map(Number);
  const cam = { x: x || 0.5, y: y || 0.25, z: z || 1 / spreadAt(f) };
  for (const clay of process.env.ALONE ? [true] : [false, true]) {
    SIGNS.clay = clay;
    const s = sky({ f, cam, w, h });
    for (let i = 0; i < 3; i += 1) s.draw();
    frames.push({ words: `${clay ? 'NEW' : 'TODAY'}  ${clock(f)}, zoom ${cam.z.toFixed(2)}`, pixels: s.pixels.slice(), w, cw: w, ch: h, k: Math.round(1200 / w) });
  }
}
sheet(path.resolve(PICS, out), frames, process.env.ALONE ? 1 : 2);

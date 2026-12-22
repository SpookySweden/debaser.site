// node drag.cjs <out> <f> <x> <y> <z> <cells a picture>: pictures one after another while the view is dragged, a part of the screen, large.
const { sky, sheet, PICS } = require('./kit.cjs');
const path = require('node:path');
const [out, f, x, y, z, by] = [process.argv[2], ...process.argv.slice(3).map(Number)];
const s = sky({ f, cam: { x, y, z } });
const frames = [];
for (let i = 0; i < 16; i += 1) {
  s.move(17);
  s.look({ x: x + (i * by) / 600 / z, y, z });
  s.draw();
  if (i >= 8 && i < 14) frames.push({ words: `dragged ${by} cells a picture, picture ${i}`, pixels: s.pixels.slice(), x: 180, y: 60, cw: 240, ch: 160, k: 3 });
}
sheet(path.join(PICS, out), frames, 3);

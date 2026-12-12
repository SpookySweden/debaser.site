// node frame.cjs <out.png> <f> [scale]: one full-screen frame, home view.
const { sky, blow, png, D } = require('./kit.cjs');
const [out, f, k] = process.argv.slice(2);
(async () => {
  D.DARK.look = 'unseen';
  const s = sky({ f: Number(f) });
  s.draw();
  await png(blow(s.pixels, 640, 0, 0, 640, 360, Number(k || 3)), out);
})();

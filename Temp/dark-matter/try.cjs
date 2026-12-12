// node try.cjs <out.png> <f> <x> <y> <z> <look> [scale] [still]
const { sky, blow, png, D } = require('./kit.cjs');
const [out, f, x, y, z, look, k] = process.argv.slice(2);
(async () => {
  D.DARK.look = look;
  const s = sky({ f: Number(f), cam: { x: Number(x), y: Number(y), z: Number(z) } });
  s.draw();
  s.move(4000);
  s.draw();
  console.log(D.DREW);
  await png(blow(s.pixels, 640, 0, 0, 640, 360, Number(k || 3)), out);
})();

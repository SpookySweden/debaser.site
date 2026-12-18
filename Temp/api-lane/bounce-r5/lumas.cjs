const harness = require('./motion-harness.cjs');
const [dir, wall, from, to] = [process.argv[2], Number(process.argv[3]), Number(process.argv[4]), Number(process.argv[5])];
const h = harness(dir, 1169, [480, 270]);
h.at(0);
let prev = 0;
for (let i = 1; i <= to * 1000 / wall; i += 1) {
  const f = h.frame(wall); const t = i * wall / 1000;
  let s = 0; for (let k = 0; k < f.length; k += 3) s += 0.3 * f[k] + 0.59 * f[k + 1] + 0.11 * f[k + 2];
  s /= f.length / 3;
  if (t >= from) console.log(t.toFixed(2), s.toFixed(2), (s - prev).toFixed(2));
  prev = s;
}

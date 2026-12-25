/** Switch off (`MEET.own` false): this tree against a plain `main`, cell for cell, over meetings of every kind: node off.cjs <main> [--on] (on: how many pictures differ, to see that it can tell). */
const { open } = require('./kit.cjs');
const path = require('node:path');
const [a, b] = [open(path.join(__dirname, '..', '..')), open(path.resolve(process.argv[2]))];
a.M.MEET.own = process.argv.includes('--on');
let [n, bad] = [0, 0];
for (const [hour, k] of [[414, 5], [416, 10], [415, 14], [415, 1]]) {
  const [s, t] = [a.sky(hour), b.sky(hour)];
  const [m, q] = [s.list()[k], t.list()[k]];
  for (const f of [-0.01, 0.05, 0.2, 0.33, 0.6, 0.9, 1.1, 1.5]) for (const z of [2, 14, 30]) {
    const [p, r] = [[s, m], [t, q]].map(([sky, meet]) => { sky.at(sky.when(meet, f)); sky.look(meet.host, z); for (let i = 0; i < 6; i += 1) sky.full(); return sky.full(); });
    n += 1;
    if (!p.every((c, i) => c === r[i])) bad += 1;
  }
}
console.log(`${n} pictures, ${bad} differ`);
process.exit(bad === 0 || process.argv.includes('--on') ? 0 : 1);

// node pace.cjs [frames]: live against this branch, frame about, at rest and dragged; the quick quarter, the middling and the slow twentieth of each, and live against live as the control.
const { sky, D, load } = require('./kit.cjs');
const { spreadAt } = load('cyclical/cosmology.js');
const N = Number(process.argv[2] || 50);
for (const [name, f, z, drag] of [['widest, at rest', 0.45, 0, 0], ['widest, dragged', 0.45, 0, 1], ['as it opens, at rest', 0.5, 1, 0], ['as it opens, dragged', 0.5, 1, 1], ['dark ages, at rest', 0.15, 0, 0], ['his moment, at rest', 0.7783, 0, 0]]) {
  const cam = { x: 0.5, y: 0.25, z: z || 1 / spreadAt(f) };
  const looks = [['live', 'unseen'], ['again', 'unseen'], ['mine', 'layer']];
  const t = { live: [], again: [], mine: [] };
  const skies = {};
  for (const [k, look] of looks) { D.DARK.look = look; skies[k] = sky({ f, cam }); for (let i = 0; i < 4; i += 1) skies[k].draw(); }
  for (let i = 0; i < N; i += 1) for (const [k, look] of looks) { D.DARK.look = look; const s = skies[k]; s.move(17); if (drag) s.look({ ...cam, x: cam.x + i / 900 / cam.z }); const a = process.hrtime.bigint(); s.draw(); t[k].push(Number(process.hrtime.bigint() - a) / 1e6); }
  const q = (a, p) => [...a].sort((x, y) => x - y)[Math.floor(a.length * p)].toFixed(1);
  console.log(name.padEnd(21), looks.map(([k]) => `${k} ${q(t[k], 0.25)} / ${q(t[k], 0.5)} / ${q(t[k], 0.95)}`).join('   '), 'ms');
}

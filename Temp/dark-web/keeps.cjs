// node keeps.cjs: is every cell of today's dark matter still there, in the same ink? (life: no clay; the finer branches and the far galaxies only add.)
const { sky, D, load } = require('./kit.cjs');
const { spreadAt } = load('cyclical/cosmology.js');
// As the dark matter leaves it, before the black holes bend what is behind them.
let left = null;
const real = D.drawUnseen;
D.drawUnseen = (px, ...rest) => { real(px, ...rest); left = px.slice(); };
let bad = 0;
for (const [f, z] of [[0.34, 0], [0.45, 0], [0.45, 1], [0.57, 1]]) {
  const cam = { x: 0.5, y: 0.25, z: z || 1 / spreadAt(f) };
  const shot = (look) => { D.DARK.look = look; const s = sky({ f, cam }); s.draw(); s.draw(); return left; };
  const [a, b] = [shot('unseen'), shot('layer')];
  const g = 0;
  let lit = 0; let off = 0; let more = 0;
  for (let i = 0; i < a.length; i += 1) { if (a[i] !== g) { lit += 1; if (a[i] !== b[i]) off += 1; } else if (b[i] !== g) more += 1; }
  bad += off;
  console.log(`f ${f} z ${cam.z.toFixed(2)}: ${lit} lit today, ${off} of them changed, ${more} added`);
}
console.log(bad === 0 ? 'ALL KEPT' : 'NOT ALL KEPT');

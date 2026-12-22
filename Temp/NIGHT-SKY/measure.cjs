// The law, measured on real galaxies: the hole's dark disc on the screen from every system, today and with the law; and the law roll by roll.
const P = require('./pictures.cjs'); const { L } = P;
const A = L.of('starfieldplus/faraway.ts'), Gr = L.of('starfieldplus/grand.ts');
const p = P.into({ kind: process.argv[2] ?? 'home' }); const g = p.sky; const heart = g.holes.find((q) => q.giant); const focal = Math.max(P.W, P.H) * 0.55; const room = P.H / 2; const SPREAD = 211 * 52;
let [was, now, least, nebula] = [0, 0, Infinity, 0];
for (const s of g.systems) {
  const d = Math.hypot(heart.x - s.x, heart.y - s.y, heart.z - s.z), arrival = ((s.reach * 52 * 1.1 + s.radius * 2) * focal) / room / SPREAD;
  // The nearest thing to it that is not it can only add: asked at its arrival, and as far off as its widest world.
  const along = A.awayAlong(arrival, arrival, d); least = Math.min(least, along);
  const cells = (Gr.grandRadius(heart.r) * focal) / d; was = Math.max(was, cells); now = Math.max(now, cells / A.awayBy(along, d));
  if (g.portrait.clouds.some((c) => Math.hypot(c.x - s.x, c.y - s.y, c.z - s.z) / c.r < 0.42)) nebula += 1;
}
console.log(process.argv[2] ?? 'home', 'systems', g.systems.length, '| hole, biggest radius in cells: today', was.toFixed(1), 'with the law', now.toFixed(3), '| least along at arrival', least, '| systems in a great nebula', nebula);
const far = []; for (let n = 40; n >= 0; n -= 1) far.push(A.awayBy(A.awayAlong(1.25 ** n, 1, 1e9), Infinity));
const steps = far.slice(1).map((v, i) => v / far[i]); console.log('most a roll', Math.max(...steps).toFixed(3), 'least', Math.min(...steps).toFixed(3), 'whole by', far.findIndex((v) => v >= 999.9) - 40, 'rolls');

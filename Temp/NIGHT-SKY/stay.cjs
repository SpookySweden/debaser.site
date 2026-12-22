// Following a world, stayed there from one minute to a later one, across the turn of a cycle too (minutes over 60).
//   node Temp/NIGHT-SKY/stay.cjs <picture.png> <from minute> <minutes to draw at, by comma>      KIND, NTH, PLANET=0 (the star), ZOOM, STEPS
const P = require('./pictures.cjs');
const [out, from, tos] = process.argv.slice(2);
const C = P.L.of('cyclical/cycle.ts'), S = P.L.of('cyclical/sim.ts'), D = P.L.of('cyclical/dive.ts'), F = P.L.of('starfieldplus/faraway.ts');
const clock = (m) => { S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + 24 * 3_600_000 + Math.round((m / 60) * 600_000); };
const p = P.into({ kind: process.env.KIND ?? 'spiral', hour: Number(from), nth: Number(process.env.NTH ?? 0) });
const k = P.near(p.sky, Number(process.env.RIM ?? 0.5));
const N = P.L.of('starfieldplus/nightsky.ts'); const told = N.drawSmall; let last = null; N.drawSmall = (...a) => { last = { share: a[4].share, grow: a[4].grow, focal: a[3].focal }; return (last.drawn = told(...a)); };
P.stand(p, k, process.env.PLANET === '0' ? { zoom: 0.05 } : { planet: P.worldOf(p.sky.systems[k]), zoom: Number(process.env.ZOOM ?? 1) });
const pictures = [];
let at = Number(from);
for (const to of tos.split(',').map(Number)) {
  // (The clock goes on a little at a time, so that every act of the cycle is passed through.)
  const steps = Number(process.env.STEPS ?? 40);
  for (let n = 1; n <= steps; n += 1) { clock(at + ((to - at) * n) / steps); p.skip(3); p.draw(); }
  at = to;
  pictures.push(P.shot(p, true, 12));
  const g = p.st.galaxy;
  console.log(`minute ${to}: cycle ${p.st.cosmos.n}, rung ${p.st.rung}, same galaxy ${g === p.sky}, following ${g?.visit?.system}/${g?.visit?.planet}, along ${F.farNow.along.toFixed(3)}, out ${g?.outer.p.toFixed(2)}, sky list ${D.skyShown(p.st)?.length ?? 'none'}, dot ${p.st.dot}, phase ${p.st.phase === null ? 'none' : JSON.stringify({ stage: p.st.phase.stage, age: p.st.phase.age })}, fade ${p.st.fade}, small galaxies ${JSON.stringify(last)}`);
}
P.png(out, pictures, 2, 1);

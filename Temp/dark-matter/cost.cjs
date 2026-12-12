// node cost.cjs [opening|web]: a whole frame with the grey against a whole frame with the dark matter unseen, in ms: still and
// dragged at three zooms; the ending, the opening and the opening's making. Frame about, the two take turns, and it is the
// quick tenth of each that is told (this machine is shared, and the slow ones are its other work).
const { sky, D, N } = require('./kit.cjs');
const quick = (a, p = 0.1) => a.sort((x, y) => x - y)[Math.floor(a.length * p)];
function pair(name, f, cam, n, moving, frames = 160) {
  const t = { goo: [], unseen: [] };
  const skies = {};
  for (const look of ['goo', 'unseen']) {
    D.DARK.look = look;
    skies[look] = sky({ f, cam, n });
    for (let i = 0; i < 20; i += 1) skies[look].draw();
  }
  for (let i = 0; i < frames; i += 1) {
    for (const look of ['goo', 'unseen']) {
      D.DARK.look = look;
      const s = skies[look];
      s.move(33);
      if (moving) s.look({ ...cam, x: cam.x + i / 720 / cam.z });
      const a = process.hrtime.bigint();
      s.draw();
      if (i >= 20) t[look].push(Number(process.hrtime.bigint() - a) / 1e6);
    }
  }
  const [a, b] = [quick(t.goo), quick(t.unseen)];
  console.log(name.padEnd(22), 'grey', a.toFixed(2), ' unseen', b.toFixed(2), ` ${b - a > 0 ? '+' : ''}${(b - a).toFixed(2)}`, ' the middle one', quick(t.goo, 0.5).toFixed(1), quick(t.unseen, 0.5).toFixed(1));
}
const what = process.argv[2];
if (what !== 'opening') for (const moving of [false, true]) for (const z of [1, 6, 16]) pair(`${moving ? 'dragged' : 'still'}, zoom ${z}`, 0.4, { x: 0.42, y: 0.24, z }, N, moving);
if (what !== 'web') {
  for (const f of [0.95, 0.984, 0.99, 0.996, 0.998]) pair(`the ending, ${f}`, f, null, N - 1, false, 80);
  for (const f of [0.004, 0.01, 0.016, 0.03, 0.05, 0.085]) pair(`the opening, ${f}`, f, null, N, false, 80);
  // Its making, a little a frame, as the last minutes of the cycle do it.
  const cycle = sky({ f: 0.2, n: N + 1 }).state.cycle;
  const took = [];
  for (let done = null; done === null; ) {
    const a = process.hrtime.bigint();
    done = D.pourOf(cycle, 1.5);
    took.push(Number(process.hrtime.bigint() - a) / 1e6);
  }
  console.log('the opening made in', took.reduce((a, b) => a + b, 0).toFixed(0), 'ms over', took.length, 'frames; all but the longest few under', quick(took, 0.97).toFixed(1), 'ms');
}

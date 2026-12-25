// Which squares a list of eyes asks for, all levels down to FIELD; makes them. `eyes`: what eyeAt gives. As the drawer picks them (round/squares.ts), corners and all, only without a card.
const W = require('./world.cjs');
async function need(C, eyes, { stepCells = C.KNOBS.stepCells, deepest = 7, say = () => {} } = {}) {
  const roots = [0, 1, 2, 3, 4, 5].map((f) => C.makeNode(0, f, 0, 0, null)), done = new Set(), all = new Set(), row = new Float32Array(C.FLOATS), drawn = [], missing = []; let left = eyes;
  for (let turn = 0; turn < 60 && left.length > 0; turn += 1) {
    const want = new Set(), again = [];
    for (const eye of left) {
      let short = false;
      for (let deep = 0; deep < 40; deep += 1) {
        C.pick(roots, eye, stepCells, deepest, (n) => done.has(n.name), drawn, missing); if (missing.length === 0) break; let made = 0;
        for (const { node: n } of missing) { all.add(n.square); const S = W.read(n.square), up = n.parent === null ? null : W.read(n.parent.square); if (S === null || (n.parent !== null && up === null)) { want.add(n.square); continue; } C.cornersOf(n, S, up, row); n.risen = 1; done.add(n.name); made += 1; }
        if (made === 0) { short = true; break; }
      }
      if (short) again.push(eye);
    }
    const t = Date.now(), n = await W.many([...want]); if (want.size > 0) say(`turn ${turn}: ${n} squares made in ${Date.now() - t} ms, ${again.length} eyes wait`); left = again;
  }
  return [...all];
}
module.exports = { need };
if (require.main === module) (async () => { const C = W.code(), q = W.river(), d = Math.PI / 180, eyes = []; const set = (process.argv[2] ?? '40000,4000,1.7').split(',').map(Number);
  for (const up of set) for (let a = -25; a <= 25; a += 5) eyes.push(C.eyeAt(q.at, q.height, up, q.yaw + a * d, (up > 20000 ? -48 : up > 1000 ? -33 : -5) * d, 74, 600, 323, up > 1000 ? up / Math.tan((up > 20000 ? 48 : 33) * d) : 0));
  const t = Date.now(), all = await need(C, eyes, { say: console.log }); const by = {}; for (const n of all) by[n[0]] = (by[n[0]] ?? 0) + 1; console.log(all.length, 'squares', by, Date.now() - t, 'ms'); W.rest(); })();

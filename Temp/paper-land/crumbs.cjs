// PAPER LAND's artifacts, counted (the coordinator's measure, from what Luke saw in the first film): of the cells of an edge (lit or dark), how many
// belong to a piece of fewer than six; how many come and go within three pictures while the view hardly moves.
//   node Temp/paper-land/crumbs.cjs [--rev <commit>]      (6836c757: the first film's code)
const { Worker, isMainThread, workerData, parentPort } = require('node:worker_threads');
const VIEWS = [['desert', 4, 1.008], ['temperate', 0, 1.012], ['temperate', 0, 1.02], ['temperate', 0, 1.05], ['ice', 1, 1.012], ['temperate', 0, 1.3], ['desert', 4, 1.3], ['temperate', 0, 2.2]];
/** The edges of a picture: cells clearly lighter or darker than the commonest of the five by five round them... told by paper.ts itself where it says what a cell is. */
function edges(L, conf) {
  const out = [];
  L.fly(L.L, { ...conf, clouds: false, W: 480, H: 270 }, (f) => out.push({ kind: Uint8Array.from(L.L.PAPERS.edgeCells()), W: f.W, H: f.H }));
  return out;
}
function crumbs({ kind, W, H }) {
  const seen = new Uint8Array(W * H);
  let all = 0;
  let small = 0;
  const pile = [];
  for (let i = 0; i < W * H; i += 1) {
    if (kind[i] === 0 || seen[i] === 1) continue;
    pile.push(i);
    seen[i] = 1;
    let n = 0;
    while (pile.length > 0) {
      const c = pile.pop();
      n += 1;
      const x = c % W;
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const y = ((c / W) | 0) + dy;
        if (x + dx < 0 || x + dx >= W || y < 0 || y >= H) continue;
        const o = y * W + x + dx;
        if (kind[o] !== 0 && seen[o] === 0) { seen[o] = 1; pile.push(o); }
      }
    }
    all += n;
    if (n < 6) small += n;
  }
  return { all, small };
}
/** Cells of an edge one cell wide both ways (none beside it left or right of it nor above or below by more than itself): a line thinner than the law allows. */
function thin({ kind, W, H }) {
  let all = 0;
  let one = 0;
  for (let y = 1; y < H - 1; y += 1) for (let x = 1; x < W - 1; x += 1) {
    const i = y * W + x;
    if (kind[i] === 0) continue;
    all += 1;
    // (No two by two square of the edge holds it.)
    let square = false;
    for (const [a, b] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) { const o = i + a + b * W; if (kind[o] && kind[o + 1] && kind[o + W] && kind[o + W + 1]) square = true; }
    if (!square) one += 1;
  }
  return { all, one };
}
module.exports = { crumbs, thin };
if (isMainThread && require.main === module) {
  const rows = [];
  let next = 0;
  const go = () => { const k = next++; if (k >= VIEWS.length) return; new Worker(__filename, { workerData: VIEWS[k] }).on('message', (m) => { rows[k] = m; if (rows.filter(Boolean).length === VIEWS.length) console.table(rows); go(); }).on('error', (e) => { console.error(e); process.exit(1); }); };
  for (let n = 0; n < 4; n += 1) go();
} else if (!isMainThread && Array.isArray(workerData)) {
  const { load, fly } = require('../terrain-readable/lib.cjs');
  const L = load();
  L.FIN.READ.on = true;
  L.PAPER.on = true;
  const [kind, nth, away] = workerData;
  const [f] = edges({ L, fly }, { kind, nth, away, path: 'still', frames: 1 });
  const c = crumbs(f);
  const t = thin(f);
  // (Picture to picture, dragged slowly: an edge's cell there in the second of three and in neither of the others.)
  const run = edges({ L, fly }, { kind, nth, away, path: 'drag', frames: 12, skip: 40, pace: 0.05 });
  let blink = 0;
  let sum = 0;
  for (let n = 1; n + 1 < run.length; n += 1) for (let i = 0; i < run[n].kind.length; i += 1) { if (run[n].kind[i] === 0) continue; sum += 1; if (run[n - 1].kind[i] === 0 && run[n + 1].kind[i] === 0) blink += 1; }
  parentPort.postMessage({ view: workerData.join(' '), 'edge cells': c.all, 'in crumbs %': +(100 * c.small / c.all).toFixed(2), 'one cell wide %': +(100 * t.one / t.all).toFixed(1), 'blinking %': +(100 * blink / sum).toFixed(2) });
}

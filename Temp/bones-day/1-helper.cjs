// Step 1's proof: a piece grown by a helper in a real thread of its own is the bench's, byte for byte: the world's coarse land, and one way down all the levels at the town, the tables and the film's landing.
// node Temp/bones-day/1-helper.cjs [--plant: a helper that missed the switch]
const { Worker } = require('node:worker_threads'), crypto = require('node:crypto'), path = require('node:path'), X = require('../world-ladder/lib.cjs');
const PLACES = require('./places.cjs'), plant = process.argv.includes('--plant'), t0 = Date.now(), print = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => ArrayBuffer.isView(v)).map(([k, v]) => [k, crypto.createHash('sha1').update(Buffer.from(v.buffer, v.byteOffset, v.byteLength)).digest('hex').slice(0, 12)]));
(async () => {
  const L = X.open({ deep: true }, 'rain,seas'); let same = 0, other = 0, first = '';
  for (const world of [...new Set(PLACES.map((p) => p.world))]) {
    const W = X.world(L, world), names = []; for (const p of PLACES.filter((q) => q.world === world)) for (let l = 1; l <= 7; l += 1) names.push(L.ball.pieceAt(l, ...p.q)); const mine = new Map(names.map((n) => [n, X.grow(L, W.land, n)])), all = [...W.land.kept.keys(), ...(W.land.deep?.keys() ?? [])];
    const w = new Worker(path.join(__dirname, 'helper-thread.cjs'), { env: { ...process.env, ...(plant ? { BONES_OFF: '1' } : {}) } }), wait = new Map(); let up; const ready = new Promise((ok) => { up = ok; }); w.on('message', (m) => { if (m.type === 'up') up(m.on); else if (m.id !== undefined) { const f = wait.get(m.id); wait.delete(m.id); f(m); } }); w.on('error', (e) => { throw e; });
    const on = await ready; w.postMessage({ type: 'init', epoch: 1, world: W.w, net: null }); let id = 0; const grow = (name) => new Promise((ok) => { id += 1; wait.set(id, ok); w.postMessage({ type: 'land-grow', id, name }); });
    const its = await grow(-1), judge = (n, a, b) => { const p = print(a), q = b ? print(b) : {}, bad = Object.keys(p).filter((k) => p[k] !== q[k]); if (bad.length) { other += 1; first ||= `${n}: ${bad.join(', ')}`; } else same += 1; }; judge(`${world} the coarse land`, W.land.world, its.world);
    // (Every piece the bench grew on its way, parents first, all by the helper itself: nothing is handed to it.)
    all.sort((a, b) => L.ball.whereIs(a).l - L.ball.whereIs(b).l); for (const n of all) { const m = await grow(n), b = W.land.kept.get(n) ?? W.land.deep.get(n); judge(`${world} level ${L.ball.whereIs(n).l} piece ${n}`, b, m.piece); }
    console.log(world, 'the helper reads its switches as', JSON.stringify(on), all.length, 'pieces', mine.size, 'of them at the places'); await w.terminate();
  }
  console.log(same, 'the same byte for byte,', other, 'other', first, Date.now() - t0, 'ms'); console.log(other ? 'RED' : 'HELPER IS BENCH: holds'); process.exit(other ? 1 : 0);
})();

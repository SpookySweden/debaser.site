// @serial: measures memory. The ride: so many worlds one after another (each from orbit and near its ground), twice round; what the stores hold and what the process does. Without a browser.
//   node --expose-gc Temp/worlds-let-go/ride.cjs [--which git:<commit>] [--worlds 24] [--rounds 2] [--forget all | ground] (every world but the last taken out by hand, on whatever code: is it the cause?)
'use strict';
const K = require('./kit.cjs');
const arg = (n, or) => { const i = process.argv.indexOf(n); return i < 0 ? or : process.argv[i + 1]; };
(async () => {
  const p = await K.open({ which: arg('--which', 'new') });
  const list = K.worldsOf(p, +arg('--worlds', 24)), rounds = +arg('--rounds', 2), forget = arg('--forget', '');
  console.log(`${list.length} worlds: ${list.map((a) => a.join(':')).join(' ')}`);
  let first = null;
  for (let r = 1; r <= rounds; r += 1) for (const [n, at] of list.entries()) {
    const ball = K.visit(p, at);
    if (forget !== '') for (const [key, w] of [...p.g.terrain.worlds]) if (key !== `${at[0]}:${at[1]}:-1` && w !== null) { if (forget === 'all') p.g.terrain.worlds.delete(key); p.g.terrain.seen.delete(w.key); p.g.terrain.made?.delete(w.key); p.g.terrain.madeDetail?.delete(w.key); p.g.terrain.madeFrom?.delete(key); }
    const m = K.memory(), h = K.held(p);
    first ??= m;
    if (n < 2 || n % 4 === 3) console.log(`round ${r} world ${String(n + 1).padStart(2)}  ball ${ball.r.toFixed(0)} cells${ball.down ? ', down' : ', NOT DOWN'}  heap ${K.mb(m.heap)} rows ${K.mb(m.rows)} (+${K.mb(m.heap + m.rows - first.heap - first.rows)}) rss ${K.mb(m.rss)}  seen ${h.seen} worlds ${h.worlds} made ${h.made} | tiles ${h.count}: ${K.mb(h.tiles)} rivers ${K.mb(h.rivers)} clouds ${K.mb(h.clouds)} inks ${K.mb(h.inks)} waiting ${K.mb(h.waiting)}`);
  }
})().catch((e) => { console.error(e); process.exit(1); });

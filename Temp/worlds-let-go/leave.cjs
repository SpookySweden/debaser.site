// @serial: measures memory. Does another galaxy free the ground of the one left? Three galaxies one after another, five worlds in each, and out to the web after each.
//   node --expose-gc Temp/worlds-let-go/leave.cjs [--which git:<commit>]
'use strict';
/** A moment of a cycle in which these three have worlds in the light. */
const LIT = Date.UTC(2026, 11, 26, 1, 18);
const K = require('./kit.cjs');
(async () => {
  const at = process.argv.indexOf('--which'), p = await K.open({ at: LIT, which: at < 0 ? 'new' : process.argv[at + 1] });
  const none = K.memory(), mb = (m) => K.mb(m.heap + m.rows - none.heap - none.rows), skies = [], say = async (what) => { p.drawn.view = null; await new Promise((r) => setTimeout(r, 50)); const m = K.memory(); console.log(`${what}: +${mb(m)} MB; of the grounds of the galaxies so far, held: ${skies.map((s) => (s.deref() === undefined ? 'no' : 'YES')).join(' ')}`); };
  for (const [n, share] of [0.2, 0.4, 0.5].entries()) {
    if (n > 0) p.enter(share);
    const list = K.worldsOf(p, 5);
    for (const one of list) K.visit(p, one, { look: 30, low: 0 });
    skies.push(new WeakRef(p.g.terrain));
    await say(`galaxy ${n + 1}, ${list.length} worlds looked at`);
    for (let i = 0; i < 4000 && p.state.rung !== 'cosmos'; i += 1) { if (i % 12 === 0) p.act('wheel-out'); p.step(); if (i % 3 === 0) p.draw(); }
    // (Well out of it: near its dot a galaxy is kept ready on purpose, for whoever turns back.)
    for (let i = 0; i < 12; i += 1) { p.act('wheel-out'); p.play(8); }
    await say(`   and left (${p.state.rung})`);
  }
})().catch((e) => { console.error(e); process.exit(1); });

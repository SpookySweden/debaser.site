// THE NEAR CLOUDS' TWO HELPER THREADS, stood in for in Node: the very same hand (`ring-hand.ts`), called in this process, its answers held back for as long as a thread in Chromium takes
// (measured by helpers.cjs at 600 x 323; so and so much a cell, one thing after another), counted by the world's own clock: the same picture every time, on any machine.
'use strict';
/** Nanoseconds a cell, and what each ring takes beside that (ms: the message there and back, the clouds set down). */
const CELL = 270, BESIDE = 3;
/** And what an asking for rows of the page's windows takes (`gas/rows.ts`), ms. */
const ROWS = 9;
module.exports = (kit, cost = { cell: CELL, beside: BESIDE, rows: ROWS }) => {
  const R = kit.of('starfieldplus', 'gas', 'rings.ts'), H = kit.of('starfieldplus', 'gas', 'ring-hand.ts'), all = [];
  let clock = 0;
  R.ringThread.start = () => {
    const it = { onmessage: null, onerror: null, free: 0, line: [], terminate() { const n = all.indexOf(it); if (n >= 0) all.splice(n, 1); }, postMessage(said) {
      if ('air' in said) return void hand(said);
      if ('rows' in said) { it.free = Math.max(clock, it.free) + (cost.rows * 60) / 1000; return void it.line.push({ said, ms: cost.rows, due: it.free }); }
      const ms = cost.beside + (said.many * (said.r1 - said.r0) * cost.cell) / 1e6;
      it.free = Math.max(clock, it.free) + (ms * 60) / 1000; it.line.push({ said, ms, due: it.free });
    } };
    const hand = H.ringHand((made) => it.onmessage?.({ data: { ...made, ms: it.ms } }));
    it.hand = (one) => { it.ms = one.ms; hand(one.said); };
    all.push(it); return it;
  };
  /** Called before each picture: what is due by now is handed over. */
  return (state) => { const now = state.clock * 60; if (now < clock) for (const it of all) { it.free = now; for (const one of it.line) one.due = now; } clock = now; for (const it of all) while (it.line.length > 0 && it.line[0].due <= now + 1e-6) it.hand(it.line.shift()); };
};

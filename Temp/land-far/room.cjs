/* eslint-disable */
// HOW MANY SQUARES OF LAND A MOVEMENT WANTS AT ONCE, and how much of the picture comes late for want of room: the choosing bench's own movements (Temp/choose-land/sim.cjs), its own clock, no card. So a run gives the same numbers twice.
//   node Temp/land-far/room.cjs <WALKING|TURNING|FALLING|TURNING FAST>        one movement a call: four calls side by side
'use strict';
const { world, run } = require('../choose-land/sim.cjs'), move = process.argv[2] ?? 'TURNING';
(async () => {
  const w = await world(), use = [], r = await run(w, 'new', move, { seconds: move === 'FALLING' ? 7 : 5, each: (round) => { let n = 0; for (const s of round.skins.values()) if (s.seen >= round.frame - 1) n += 1; use.push(n); } });
  use.sort((a, b) => a - b); const three = (v) => v.map((x) => Math.round(x)).join(' / ');
  console.log(`${move}: room for ${r.round.free.length + r.round.skins.size}; in use, middle / one in twenty / most ${use[use.length >> 1]} / ${use[Math.floor(use.length * 0.95)]} / ${use.at(-1)}; cells seen late ${three(r.one)} of 193,800; made ${r.skins}, given up ${r.evicted}; helpers busy ${(r.busy * 100).toFixed(0)} in 100; step ${r.step.toFixed(2)}`);
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });

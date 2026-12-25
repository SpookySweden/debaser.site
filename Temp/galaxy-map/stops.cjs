/* THE GALAXY'S MAP: at how many stops of the wheel a galaxy has one, rolled out from beside the sun one arrives at: every galaxy should have one at two or more.   node Temp/galaxy-map/stops.cjs [--many 8] [--screen 480x258] [--at 0.55,0.52, where the hand points] */
'use strict';
const { open } = require('./kit.cjs'), opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; }, [w, h] = opt('screen', '480x258').split('x').map(Number), many = Number(opt('many', 8)), first = Number(opt('first', 0));
for (const kind of opt('kinds', 'spiral,giant,dwarf').split(',')) for (let nth = first; nth < first + many; nth += 1) {
  const me = open({ kind, nth, w, h, far: null, post: 1, at: opt('at', '0.5,0.5').split(',').map(Number) }), M = me.L('cyclical/post-map.ts'), at = []; for (let r = 0; r < 7; r += 1) { for (let k = 0; k < 40; k += 1) me.step(); if (me.state.rung !== 'galaxy') break; if (M.restsNow(me.g)) at.push(me.far().toFixed(2)); me.roll(-1, 30); }
  console.log(`${kind} ${nth}: ${at.length} stops, ${at.join(' ')}`);
}

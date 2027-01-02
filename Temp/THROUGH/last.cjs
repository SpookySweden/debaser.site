/* Which galaxy a universe takes last, by the law that is on and by THE ONE CENTRE's (one engine, the switch turned in it). node Temp/THROUGH/last.cjs */
'use strict';
const { engine } = require('../THE-VIEW/load.cjs');
const e = engine(), R = e.lib('cyclical/rails.ts'), S = e.lib('cyclical/ending-switch.ts'), E = e.lib('cyclical/ending.ts');
const clock = (f) => `${Math.floor(f * 60)}:${String(Math.floor((f * 3600) % 60)).padStart(2, '0')}`;
for (const n of [674, 675, 4110]) {
  const said = [false, true].map((on) => {
    S.ONE_CENTRE.on = on;
    const { swallow } = R.patchRailsOf(R.makeCycle(0, n, { detail: 'low' }));
    let last = -1, out = 0;
    for (let i = 0; i < swallow.length; i += 1) { if (swallow[i] < Infinity && (last < 0 || swallow[i] > swallow[last])) last = i; if (swallow[i] > 49 / 60) out += 1; }
    return `${on ? 'ONE CENTRE' : 'today'}: galaxy ${last} at ${clock(swallow[last])}, ${swallow.filter((v) => v === swallow[last]).length} at that moment, ${out} left at 49:00`;
  });
  console.log(n, said.join(' | '));
}
console.log('the switch is read:', E.reachAt(0.75) > 0);

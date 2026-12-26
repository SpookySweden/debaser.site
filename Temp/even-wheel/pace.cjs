/* The eye's pace, picture by picture, stage by stage. node Temp/even-wheel/pace.cjs <stage> <out.json> [--root <commit or folder>] [--ways] [--journey: every switch of ?journey=1, for a commit that has them] [--glide] */
const fs = require('node:fs');
const K = require('./kit.cjs');
const [stage, file] = process.argv.slice(2), has = (n) => process.argv.includes(n), opt = (n) => (has(n) ? process.argv[process.argv.indexOf(n) + 1] : null);
const all = {};
for (const hand of Object.keys(K.HANDS)) {
  const me = K.place(opt('--root') ?? K.ROOT, stage, { ways: has('--ways'), journey: has('--journey'), before: (L) => { if (has('--glide')) L('even-wheel.ts').EVEN_WHEEL.on = true; } });
  const times = K.HANDS[hand](me);
  // (The ground one is come to from above; its way out begins below.)
  for (const way of ['in', 'out']) {
    const list = stage === 'walk' ? K.walk(me, times, way === 'in' ? 'up' : 'down') : K.ride(me, times, `wheel-${way}`);
    K.rest(me, 90);
    const p = K.pulse(list, times), s = K.settles(list, times);
    all[`${hand}-${way}`] = { times, list, pulse: p, settles: s, stages: [...new Set(list.map((q) => q.stage))] };
    console.log(`${stage}${has('--ways') ? '+ways' : ''}\t${hand}\t${way}\t${p === null ? '-' : `${p.least.toFixed(2)}\t${p.mean.toFixed(2)}\t${p.most.toFixed(2)}\t${p.times === Infinity ? 'stands' : p.times.toFixed(1)}\t${p.handed}`}\t${s.toFixed(2)}\t${all[`${hand}-${way}`].stages.join('>')}`);
  }
}
if (file) fs.writeFileSync(file, JSON.stringify(all));

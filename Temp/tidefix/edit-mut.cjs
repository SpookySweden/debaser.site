const fs = require('fs');
const f = 'Temp/cyclical/mutate-tide.cjs';
let s = fs.readFileSync(f, 'utf8');
const crlf = s.includes('\r\n');
s = s.replace(/\r\n/g, '\n');
const old = '  const plan = planKeys(sepOf, fold, meanR);';
const neu = '  const plan = yield* planKeys(sepOf, fold, mean);';
if (s.split(old).length !== 5) throw new Error('clock/random text count ' + s.split(old).length);
s = s.split(old).join(neu);
const anchor = "];\nconst run = (file, extra = {})";
if (s.split(anchor).length !== 2) throw new Error('anchor');
const add = `  // GL7b run 3, THE TIDE'S FIVE FIXES (20.8)
  ['fold-given-a-default-again', [['  fold: number,\\n  mean: number,\\n): Generator', '  fold: number = 1,\\n  mean: number,\\n): Generator', 1]]],
  ['mean-radius-given-a-default-again', [['  fold: number,\\n  mean: number,\\n): Generator', '  fold: number,\\n  mean: number = 2200,\\n): Generator', 1]]],
  ['hole-takes-its-partners-radius-again', [['const plan = yield* planKeys(sepOf, fold, mean);', 'const plan = yield* planKeys(sepOf, fold, ((a.radius || b.radius) + (b.radius || a.radius)) / 2);', 1]]],
  ['rates-wrong-on-the-inner-rings (a proof over the outer ones alone would miss it)', [['sd.rate[at] = (x[i] * vx[i] + z[i] * vz[i]) / hi - outN;', 'sd.rate[at] = (job.track < 12 ? 3 : 1) * ((x[i] * vx[i] + z[i] * vz[i]) / hi - outN);', 1], ['sd.rate[at + 1] = (x[i] * vz[i] - z[i] * vx[i]) / (hi * hi) - turnN;', 'sd.rate[at + 1] = (job.track < 12 ? 3 : 1) * ((x[i] * vz[i] - z[i] * vx[i]) / (hi * hi) - turnN);', 1]]],
  ['key-plan-search-in-one-go (the first slice would take its 30 ms)', [['    if (m % PLAN_SLICE === 0) yield 0;', '', 1]]],
`;
s = s.replace(anchor, () => add + anchor);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');

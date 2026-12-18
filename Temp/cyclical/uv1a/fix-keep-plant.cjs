// The 'no most a frame' plant takes the whole capped loop out (a loop limit alone leaves the q < most test in place).
const fs = require('fs');
const f = require('path').join(__dirname, 'fix-keep.cjs');
let s = fs.readFileSync(f, 'utf8');
const a = `"  'no most a frame': [SIM, '  for (let q = 0; q < Math.min(kept, shaped.length); q += 1) {', '  for (let q = 0; q < shaped.length; q += 1) {'],"`;
if (s.split(a).length !== 2) throw new Error('no fit');
s = s.replace(a, () => `"  'no most a frame': [SIM, '  const kept = STAMP_LOOK.most + STAMP_LOOK.keep;\\\\n  for (let q = 0; q < Math.min(kept, shaped.length); q += 1) {\\\\n    if (q < STAMP_LOOK.most || (last !== undefined && last.has(c.dot[shaped[q]]))) ALLOWED[shaped[q]] = 1;\\\\n  }', '  for (let q = 0; q < shaped.length; q += 1) ALLOWED[shaped[q]] = 1;'],"`);
fs.writeFileSync(f, s);
console.log('ok');

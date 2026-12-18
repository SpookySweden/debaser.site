const fs = require('node:fs');
const clean = (t) => t.split('\n').filter((l) => !/^heavy-step: waiting|second lane: not|^worker:|DEP0190|trace-deprecation/.test(l)).join('\n').trim();
const all = clean(fs.readFileSync('Temp/tide/all5.log', 'utf8'));
const sec = (name) => {
  const i = all.indexOf('===== ' + name + ':');
  const j = all.indexOf('===== ' + name + ': exit', i);
  return all.slice(i, all.indexOf('\n', j) < 0 ? undefined : all.indexOf('\n', j)).trim();
};
const rd = (f) => clean(fs.readFileSync(f, 'utf8'));
const out = [
  fs.readFileSync('Temp/tide/report-head.md', 'utf8'),
  '### node Temp/check-cyclical-tide.cjs (all-in-one driver, SERVER)',
  '```', sec('CHECK'), '```',
  '### node Temp/check-cyclical-tide.cjs --time (--worker-only, gaming PC)',
  '```', rd('Temp/tide/time.log'), '```',
  '### The plants, full run (driver, SERVER)',
  '```', sec('PLANTS'), '```',
  '### clock-read and math-random-call, re-aimed (SERVER)',
  '```', rd('Temp/tide/p1.log'), rd('Temp/tide/p2.log'), '```',
  '### The sheet script',
  '```', sec('SHEET'), '```',
  '### check-structure (node, directly), tsc, eslint',
  '```', sec('STRUCTURE'), sec('TSC'), sec('ESLINT'), '```',
  '',
].join('\n');
fs.writeFileSync('Temp/api-lane/REPORT-api1218-tidekeys.md', out);
console.log(out.length);

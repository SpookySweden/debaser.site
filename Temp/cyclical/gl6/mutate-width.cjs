// CYCLICAL GL6a plants: each must turn check-cyclical-readout red (run through `npm run checks -- --only`, so the compile is fresh).
const fs = require('fs');
const { spawnSync } = require('child_process');
const PLANTS = [
  ['the line dropped', 'app/components/backdrops/CyclicalReadout.tsx', '{width === null ? null : <div data-cyclical-width="">{width}</div>}', ''],
  ['shown at every scale', 'app/lib/backdrops/cyclical/readout.ts', '  if (scale !== 0) return null;\n', ''],
  ['the wrong moment (a quarter of a cycle on)', 'app/lib/backdrops/cyclical/readout.ts', 'return widthLine(cycleAt(nowMs, minutes).f);', 'return widthLine((cycleAt(nowMs, minutes).f + 0.25) % 1);'],
  ['above the where line', 'app/components/backdrops/CyclicalReadout.tsx', '        {where === null ? null : <div data-cyclical-where="">{where}</div>}\n        {width === null ? null : <div data-cyclical-width="">{width}</div>}\n', '        {width === null ? null : <div data-cyclical-width="">{width}</div>}\n        {where === null ? null : <div data-cyclical-where="">{where}</div>}\n'],
];
const run = () => spawnSync('npm', ['run', '-s', 'checks', '--', '--only', 'check-cyclical-readout'], { encoding: 'utf8', shell: true, maxBuffer: 1 << 26 });
const ok = (r) => /^ok\s+check-cyclical-readout/m.test((r.stdout || '') + (r.stderr || ''));
console.log(ok(run()) ? 'green  unplanted' : 'RED    unplanted');
let bad = 0;
for (const [name, file, from, to] of PLANTS) {
  const raw = fs.readFileSync(file, 'utf8');
  const lf = raw.replace(/\r\n/g, '\n');
  if (lf.split(from).length !== 2) { console.log(`NO TEXT ${name}`); bad += 1; continue; }
  fs.writeFileSync(file, raw.includes('\r\n') ? lf.replace(from, to).replace(/\n/g, '\r\n') : lf.replace(from, to));
  try {
    const caught = !ok(run());
    console.log(`${caught ? 'red   ' : 'GREEN '} ${name}`);
    if (!caught) bad += 1;
  } finally {
    fs.writeFileSync(file, raw);
  }
}
console.log(bad === 0 ? 'mutate-width: all plants red' : `mutate-width: ${bad} not caught`);

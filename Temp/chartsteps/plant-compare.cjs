// M4d: the plant "a pause that changes the order of work", caught by proof 2 (the 21 charts against 96bbfdf4's), which only it can see:
// every way of driving the same broken walk gives the same wrong chart, so the hook-up check's own three-way comparison cannot.
//   node Temp/chartsteps/plant-compare.cjs      (after run.cjs has written base-snap.json and now-out)
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const HERE = __dirname;
const [from, to] = [path.join(HERE, 'now-out'), path.join(HERE, 'plant-out')];
fs.rmSync(to, { recursive: true, force: true });
fs.cpSync(from, to, { recursive: true });
const file = path.join(to, 'cyclical', 'chart.js');
const text = fs.readFileSync(file, 'utf8');
const rx = /if \(k > n && \(k - n\) % exports\.EXTRAS_PER_PIECE === 0\)\s*yield;/;
const next = text.replace(rx, () => 'if (k > n && (k - n) % exports.EXTRAS_PER_PIECE === 0) { yield; k += 1; if (k >= all) break; }');
if (next === text) throw new Error('nothing to break');
fs.writeFileSync(file, next);
const run = (args) => spawnSync(process.execPath, args, { encoding: 'utf8' });
const s = run([path.join(HERE, 'snap.cjs'), to, path.join(HERE, 'plant-snap.json')]);
if (s.status !== 0) throw new Error(`${s.stdout}${s.stderr}`);
const c = run([path.join(HERE, 'compare.cjs'), path.join(HERE, 'base-snap.json'), path.join(HERE, 'plant-snap.json')]);
const bad = c.stdout.split('\n').filter((l) => /^(BAD|COMPARE)/.test(l));
console.log(bad.slice(0, 4).join('\n'));
console.log(c.status !== 0 ? 'plant "a pause that skips an extra sun" is RED against 96bbfdf4' : 'plant still GREEN (not caught)');
fs.rmSync(to, { recursive: true, force: true });
process.exit(c.status !== 0 ? 0 : 1);

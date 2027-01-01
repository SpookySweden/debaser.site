/*
 * THE MAP AT REST: when does the engine (V8) throw away the fast form of a function, in which picture, and why; and when has it made it again? `why.cjs`'s ride with V8's own log on.
 *   node Temp/map-at-rest/deopt.cjs <universe> <minute>
 * Which functions and why are the same on any computer with this Node; the ms are this computer's.
 */
'use strict';
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const [N, M] = process.argv.slice(2, 4);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'deopt-')), log = path.join(dir, 'v8.log'), out = path.join(dir, 'ride.json');
const run = spawnSync(process.execPath, ['--log-code', '--log-deopt', '--no-logfile-per-isolate', `--logfile=${log}`, path.join(__dirname, 'why.cjs'), N, M], { encoding: 'utf8', env: { ...process.env, RIDE_OUT: out }, maxBuffer: 1 << 28 });
console.log(run.stdout.split('\n').filter((l) => /^WHY/.test(l)).join('\n'));
if (run.status !== 0) { console.error(run.stderr); process.exit(1); }
const { mark, shots } = JSON.parse(fs.readFileSync(out, 'utf8'));
const names = new Map(), made = [], thrown = [];
let zero = null;
for (const line of fs.readFileSync(log, 'utf8').split('\n')) {
  const p = line.split(',');
  if (p[0] === 'code-creation') {
    // code-creation,kind,tier,time,address,size,name,...,sign (* and + are the fast forms)
    const [time, address, name] = [Number(p[3]), p[4], p[6]];
    names.set(address, name);
    if (name?.includes('mark-of-the-ride') && zero === null) zero = time / 1000 - mark;
    const sign = p[p.length - 1];
    if (/^[*+]/.test(sign) || /^[*+]/.test(p[8] ?? '')) made.push({ time, name });
  } else if (p[0] === 'code-move') names.set(p[2], names.get(p[1]));
  else if (p[0] === 'code-deopt') thrown.push({ time: Number(p[1]), name: names.get(p[3]) ?? p[3], rest: p.slice(6).join(',') });
}
if (zero === null) { console.error(`the mark is not in the log (${names.size} names)`); process.exit(1); }
const shotAt = (time) => shots.find((s) => time / 1000 - zero <= s.a + s.ms + 0.5 && time / 1000 - zero >= s.a - 0.5);
const from = (shots[0].a + zero) * 1000, short = (n) => String(n).replace(/ \S*[\\/]/, ' ').slice(0, 80);
const late = thrown.filter((t) => t.time >= from);
console.log(`DEOPT ${N}:${M} node ${process.version}: ${thrown.length} thrown away in all, ${late.length} of them while it rode (pictures ${shots[0].q} to ${shots[shots.length - 1].q}); ${made.length} fast forms made`);
for (const t of late) {
  const s = shotAt(t.time), again = made.find((m) => m.time > t.time && m.name === t.name);
  console.log(`  picture ${s ? `${s.q}, ${s.ms.toFixed(1)} ms` : 'between two'}: ${short(t.name)} | ${t.rest.slice(0, 190)} | fast again after ${again ? `${((again.time - t.time) / 1000).toFixed(0)} ms` : 'never'}`);
}
fs.rmSync(dir, { recursive: true, force: true });

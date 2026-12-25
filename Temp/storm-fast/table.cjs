/*
 * The storm's own share, second by second: the switch off, the storm as it was (`--copy before`) and as it is, one after the other's heels in three processes at once,
 * so all three meet the same machine; `--rounds 3` times over, and of each second the quietest round, for all three alike (a busy machine's hiccups fall on any second).
 * `node Temp/storm-fast/table.cjs <water|gas> [--all] [--rounds 3] [--size 384x216]`: that is DOT SIZE 5 on Luke's laptop, the slowest that counts; 480x270 is DOT SIZE 4 there, 600x323 his desktop. What it adds = a second's middle picture with it, less the same second without.
 */
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const which = process.argv[2];
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'storm-fast-'));
const [w, h] = (process.argv.includes('--size') ? process.argv[process.argv.indexOf('--size') + 1] : '384x216').split('x');
const size = ['--w', w, '--h', h];
const runs = { off: ['--off'], was: ['--copy', 'before'], now: [] };
const rounds = process.argv.includes('--rounds') ? Number(process.argv[process.argv.indexOf('--rounds') + 1]) : 3;
(async () => {
  const [off, was, now] = [[], [], []];
  for (let r = 0; r < rounds; r += 1) {
    await Promise.all(Object.entries(runs).map(([name, more]) => new Promise((done) => spawn(process.execPath, [path.join(__dirname, 'flight.cjs'), which, ...size, ...more, '--json', path.join(dir, name)], { stdio: 'ignore' }).on('close', done))));
    Object.keys(runs).forEach((name, k) => JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8')).forEach((row, n) => { const all = [off, was, now][k]; if (all[n] === undefined) all[n] = row; else { all[n].ms = Math.min(all[n].ms, row.ms); all[n].each = all[n].each.map((v, i) => Math.min(v, row.each[i])); } }));
  }
  const mid = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
  if (process.argv.includes('--all')) off.forEach((o, n) => console.log(`${String(o.second).padStart(3)} s  off ${o.ms.toFixed(1).padStart(5)}  was ${was[n].ms.toFixed(1).padStart(5)}  now ${now[n].ms.toFixed(1).padStart(5)}   adds ${(was[n].ms - o.ms).toFixed(1).padStart(5)} -> ${(now[n].ms - o.ms).toFixed(1).padStart(5)}`));
  // (The first two seconds are the machine warming up.)
  const adds = (run) => run.map((r, n) => r.ms - off[n].ms).slice(2);
  const [a, b] = [adds(was), adds(now)];
  const worst = a.indexOf(Math.max(...a));
  console.log(`${which} ${w}x${h}: the middle second off ${mid(off.map((r) => r.ms)).toFixed(1)}, was ${mid(was.map((r) => r.ms)).toFixed(1)}, now ${mid(now.map((r) => r.ms)).toFixed(1)}. The storm adds, middle second: ${mid(a).toFixed(1)} -> ${mid(b).toFixed(1)} (${(mid(b) / mid(a)).toFixed(2)}); its worst second: ${a[worst].toFixed(1)} -> ${Math.max(...b).toFixed(1)}`);
  const [o, x, y] = [off, was, now].map((run) => run.slice(1).flatMap((r) => r.each).sort((p, q) => p - q));
  const at = (l, q) => l[Math.min(l.length - 1, Math.floor(l.length * q))].toFixed(1);
  console.log(`  by picture (the first second aside): the middle ${at(o, 0.5)} / ${at(x, 0.5)} / ${at(y, 0.5)}, one in 20 slower than ${at(o, 0.95)} / ${at(x, 0.95)} / ${at(y, 0.95)}, the slowest ${at(o, 1)} / ${at(x, 1)} / ${at(y, 1)} (off / was / now)`);
  fs.rmSync(dir, { recursive: true });
})();

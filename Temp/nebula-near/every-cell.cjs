/*
 * EVERY CELL THE SAME: every picture of whole rides (in, inside, standing, out; three windows; a dark cloud; and all switches off), by its checksum, against another tree. The told clock, so both are met by the same pictures.
 *   git worktree add --detach <folder> 81f19a3e4; node Temp/nebula-near/every-cell.cjs <folder> [rides=roll,stand,...] [plant=1 (one cell of ours changed: it must be seen)] [jobs=4]
 * The other tree's checksums are kept in <folder>/.every-cell, so they are worked out once.
 */
const { spawn } = require('node:child_process'), { createHash } = require('node:crypto'), fs = require('node:fs'), path = require('node:path'), { ROOT } = require('../nebula-body/world.cjs');
const NEW = { met: 'near,inside', dark: '1' }, RIDES = {
  roll: { ...NEW, every: 20, out: 14, stop: 0.2 },
  stand: { ...NEW, rest: 3, rests: 3, stop: 0.2 },
  small: { ...NEW, every: 20, out: 14, stop: 0.2, size: '384x216' },
  quick: { ...NEW, every: 12, out: 20, stop: 0.2, size: '480x258' },
  slow: { ...NEW, every: 20, out: 10, stop: 0.2, slow: 2 },
  dark: { ...NEW, kind: 'dark', road: '1', stop: 0, past: 5, every: 20, out: 10 },
  off: { every: 20, out: 14, stop: 0.2 },
  // (All switches off, against `main`: at rest, and by a dark cloud.)
  offrest: { rest: 3, rests: 3, stop: 0.2 },
  offdark: { kind: 'dark', stop: 0, past: 5, every: 20, out: 10 },
};
const [tree, ...rest] = process.argv.slice(2), opt = Object.fromEntries(rest.map((a) => a.split('=')));
if (opt.one !== undefined) {
  const { ride } = require('./ride.cjs'), said = [];
  let n = 0;
  const p = ride({ told: '0', thin: 4, ...RIDES[opt.one], tree, clock: () => { n += 1; } }, () => {}, (q) => { if (n === 0) return; n = 0; if (opt.plant === '1' && said.length === 300) q.px[1234] ^= 1; said.push([createHash('sha1').update(q.px).digest('hex').slice(0, 16), q.it === undefined ? 99 : +(q.cell(q.it).off / q.it.size).toFixed(2)]); });
  void p;
  fs.writeSync(1, `${JSON.stringify(said)}\n`);
  process.exit(0);
}
const names = (opt.rides ?? Object.keys(RIDES).filter((n) => !/^off./.test(n)).join(',')).split(','), kept = path.join(path.resolve(tree), '.every-cell'), jobs = [], got = {};
fs.mkdirSync(kept, { recursive: true });
for (const name of names) {
  const file = path.join(kept, `${name}.json`);
  if (fs.existsSync(file)) got[`${name} was`] = JSON.parse(fs.readFileSync(file, 'utf8')); else jobs.push([name, 'was', path.resolve(tree), file]);
  jobs.push([name, 'is', ROOT, null]);
}
const go = () => {
  const job = jobs.shift();
  if (job === undefined) return Promise.resolve();
  const [name, side, root, file] = job;
  return new Promise((done, fail) => {
    const child = spawn(process.execPath, [__filename, root, `one=${name}`, ...(side === 'is' && opt.plant === '1' ? ['plant=1'] : [])], { stdio: ['ignore', 'pipe', 'pipe'] });
    let [out, err] = ['', ''];
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { err += d; });
    child.on('close', (code) => { if (code !== 0) return fail(new Error(`${name} ${side}: ${err.slice(0, 2000)}`)); got[`${name} ${side}`] = JSON.parse(out.trim().split('\n').pop()); if (file) fs.writeFileSync(file, JSON.stringify(got[`${name} ${side}`])); done(); });
  }).then(go);
};
Promise.all(Array.from({ length: Number(opt.jobs ?? 4) }, go)).then(() => {
  let bad = 0;
  for (const name of names) {
    const [a, b] = [got[`${name} was`], got[`${name} is`]], other = a.map((q, k) => k).filter((k) => a[k][0] !== b[k]?.[0]);
    if (other.length > 0 || a.length !== b.length) bad += 1;
    console.log(`${other.length === 0 && a.length === b.length ? 'SAME ' : 'OTHER'} ${name.padEnd(6)} ${a.length} pictures, ${new Set(a.map((q) => q[0])).size} different ones among them${other.length > 0 ? `; ${other.length} other, the first ${other.slice(0, 5).map((k) => `${k} (${a[k][1]} off)`).join(', ')}` : ''}${a.length !== b.length ? `; and ${b.length} against ${a.length}` : ''}`);
  }
  process.exit(bad > 0 ? 1 : 0);
}, (e) => { console.error(e.message); process.exit(2); });

/*
 * FLIGHT SPEED, the proof: the same flights (`fly.cjs`), step by step, drawn by two trees, equal in every cell and in where the camera is.
 *   node Temp/FLIGHT/same.cjs A B [--jobs 4] [--only name,name] [--plant]
 * A and B: a folder holding app/lib, or a commit. Every picture of the flight and of 40 before and after it. A is played twice (it must agree with itself);
 * --plant: a copy of B with one shade of a grain changed must be caught.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn, execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const { loader, home, FLIGHTS, THROWN, ROOT } = require('./fly.cjs');
if (process.argv[2] === '--one') {
  const [, , , root, name, plant] = process.argv;
  const was = 'const eye = Math.max(1, Math.min(EYE,', now = 'const eye = 1.02 * Math.max(1, Math.min(EYE,';
  let planted = false;
  const p = home(loader(root, (file, code) => { if (plant !== 'plant' || file !== 'starfieldplus/body.ts') return code; planted = code.includes(was); return code.replace(was, now); }), name);
  if (plant === 'plant' && !planted) throw new Error('nothing was planted');
  const prints = [];
  const run = (n) => { for (let k = 0; k < n; k += 1) { p.step(); p.draw(); const g = p.sky(), c = g.camera; prints.push(createHash('sha1').update(new Uint8Array(p.pixels.buffer)).update(JSON.stringify([c.x, c.y, c.z, c.yaw, c.pitch, c.fx, c.fy, g.visit?.arrive, g.systemsInView, g.bodiesInView])).digest('hex').slice(0, 12)); } };
  run(40); p.leave(); run(p.frames); run(40);
  console.log(JSON.stringify(prints));
} else {
  const arg = (n, or) => { const i = process.argv.indexOf(n); return i < 0 ? or : process.argv[i + 1]; };
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'same-flight-'));
  const tree = (x, tag) => { if (fs.existsSync(path.join(x, 'app', 'lib'))) return path.resolve(x); const to = path.join(tmp, tag); fs.mkdirSync(to); execFileSync('git', ['archive', '-o', `${to}.tar`, x, 'app/lib'], { cwd: ROOT }); execFileSync('tar', ['-xf', `${tag}.tar`, '-C', tag], { cwd: tmp }); return to; };
  const [A, B] = [tree(process.argv[2], 'a'), tree(process.argv[3], 'b')];
  const names = arg('--only', '') ? arg('--only').split(',') : [...Object.keys(FLIGHTS), ...Object.keys(THROWN)];
  const plant = process.argv.includes('--plant') ? 'plant' : '';
  const play = (root, name, how) => new Promise((done) => { const c = spawn(process.execPath, ['--max-old-space-size=3000', __filename, '--one', root, name, how]); let o = '', e = ''; c.stdout.on('data', (d) => (o += d)); c.stderr.on('data', (d) => (e += d)); c.on('close', (code) => done(code === 0 ? JSON.parse(o) : { error: (e || 'stopped').split('\n').filter((l) => /Error|at /.test(l)).slice(0, 3).join(' | ') })); });
  const got = {}, jobs = [];
  for (const n of names) for (const [tag, root, how] of [['a', A, ''], ['again', A, ''], ['b', B, plant]]) jobs.push(async () => { (got[n] ??= {})[tag] = await play(root, n, how); });
  const lane = async () => { while (jobs.length) await jobs.shift()(); };
  Promise.all(Array.from({ length: Number(arg('--jobs', 4)) }, lane)).then(() => {
    let bad = 0, pictures = 0;
    for (const n of names) {
      const { a, again, b } = got[n];
      const wrong = [a, again, b].find((x) => x.error);
      const differ = (p, q) => (p.length !== q.length ? 0 : p.findIndex((x, i) => x !== q[i]));
      const said = wrong ? `RED ${n}: ${wrong.error}` : differ(a, again) >= 0 ? `RED ${n}: A does not agree with itself` : differ(a, b) >= 0 ? `RED ${n}: first differs at picture ${differ(a, b)} of ${a.length}` : `same ${n}: ${a.length} pictures, ${new Set(a).size} different`;
      if (said.startsWith('RED')) bad += 1; else pictures += a.length;
      console.log(said);
    }
    fs.rmSync(tmp, { recursive: true, force: true });
    console.log(bad === 0 ? `ALL THE SAME: ${pictures} pictures in ${names.length} flights` : `${bad} of ${names.length} flights RED`);
    process.exit(bad === 0 ? 0 : 1);
  });
}

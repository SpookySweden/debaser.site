/**
 * Dead suns' clouds switched off (`nebula-hookup.ts` DEAD) against the tree they were built on: the same films, cell for cell; and the same tree twice, or it would say nothing.
 * Each film is a run of its own (side by side, on computers of their own: it changes the files), then they are compared:
 *   node Temp/SUNS-LIVES/off-same.cjs film <shot> off|again|on|base [<commit of the base>]
 *   node Temp/SUNS-LIVES/off-same.cjs compare <folder with them all> <shot> ...
 */
const { spawnSync } = require('node:child_process'), fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib');
const [what, ...rest] = process.argv.slice(2);
if (what === 'film') {
  const [shot, name, commit] = rest, out = path.join('Temp', 'SUNS-LIVES', 'out', `${shot}-${name}`);
  const go = (cmd, args, env = {}) => { const r = spawnSync(cmd, args, { env: { ...process.env, ...env }, encoding: 'utf8' }); if (r.status !== 0) throw new Error(`${cmd} ${args[0]}: ${r.stderr.slice(-600)}`); };
  if (name === 'base') { go('git', ['fetch', '-q', '--depth', '1', 'origin', commit]); go('git', ['rm', '-rq', '--cached', 'app']); fs.rmSync('app', { recursive: true }); go('git', ['checkout', '-q', 'FETCH_HEAD', '--', 'app']); }
  go(process.execPath, ['Temp/SUNS-LIVES/film.cjs', out, shot, 'film', '1', '4'], name === 'off' || name === 'again' ? { HAND: 'mine' } : {});
  console.log(`${shot} ${name}: filmed`);
} else {
  const [folder, ...shots] = rest, all = fs.readdirSync(folder, { recursive: true }).map(String);
  for (const shot of shots) {
    const of = (name) => { const f = all.find((p) => p.replace(/\\/g, '/').endsWith(`${shot}-${name}/${shot}-1.gz`)); if (f === undefined) throw new Error(`no ${shot} ${name}`); return zlib.gunzipSync(fs.readFileSync(path.join(folder, f))); };
    const apart = (a, b) => { if (a.length !== b.length || a.length === 0) throw new Error(`${a.length} and ${b.length}`); let n = 0; for (let k = 0; k < a.length; k += 3) if (a[k] !== b[k] || a[k + 1] !== b[k + 1] || a[k + 2] !== b[k + 2]) n += 1; return n; };
    const [off, again, on, base] = ['off', 'again', 'on', 'base'].map(of), said = { pictures: off.length / (480 * 270 * 3), 'off against its base': apart(off, base), 'off twice': apart(off, again), 'on against off': apart(on, off) };
    console.log(`SAME ${shot} ${JSON.stringify(said)}`);
    if (said['off against its base'] !== 0 || said['off twice'] !== 0 || said['on against off'] < 1000) process.exitCode = 1;
  }
}

/**
 * Dead suns' clouds switched off (`nebula-hookup.ts` DEAD) against the tree they were built on: the same film, picture by picture, cell for cell; and the same tree twice, or it would say nothing.
 * On a computer of its own (it changes the files): node Temp/SUNS-LIVES/off-same.cjs <commit> <shot>
 */
const { spawnSync } = require('node:child_process'), fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib');
const [commit, shot] = process.argv.slice(2), one = 480 * 270 * 3;
const run = (name, env = {}) => { const out = path.join('Temp', 'SUNS-LIVES', 'out', name); const r = spawnSync(process.execPath, ['Temp/SUNS-LIVES/film.cjs', out, shot, 'film', '1', '4'], { env: { ...process.env, ...env }, encoding: 'utf8' }); if (r.status !== 0) throw new Error(`${name}: ${r.stderr.slice(-600)}`); return zlib.gunzipSync(fs.readFileSync(path.join(out, `${shot}-1.gz`))); };
const apart = (a, b) => { if (a.length !== b.length || a.length === 0) throw new Error(`${a.length} and ${b.length}`); let n = 0; for (let k = 0; k < a.length; k += 3) if (a[k] !== b[k] || a[k + 1] !== b[k + 1] || a[k + 2] !== b[k + 2]) n += 1; return n; };
const off = run('off', { HAND: 'mine' }), again = run('again', { HAND: 'mine' }), on = run('on');
const git = (...a) => { const r = spawnSync('git', a, { encoding: 'utf8' }); if (r.status !== 0) throw new Error(r.stderr); };
git('fetch', '-q', '--depth', '1', 'origin', commit); git('rm', '-rq', '--cached', 'app'); fs.rmSync('app', { recursive: true }); git('checkout', '-q', 'FETCH_HEAD', '--', 'app');
const base = run('base');
const said = { pictures: off.length / one, 'off against its base': apart(off, base), 'off twice': apart(off, again), 'on against off': apart(on, off) };
console.log(`SAME ${shot} ${JSON.stringify(said)}`);
process.exit(said['off against its base'] === 0 && said['off twice'] === 0 && said['on against off'] > 1000 ? 0 : 1);

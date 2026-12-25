/*
 * `Temp/SPLIT-OMEGA/same-sky.cjs`'s 27 scenes, this tree (the switch as it ships) against a commit. The commit's own pictures are played twice the first time
 * (it must agree with itself), then kept by its id, so later runs play this tree alone.   node Temp/hole-far/same.cjs [commit] [--only a,b] [--jobs 4]
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn, execFileSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..', '..');
const PLAYER = path.join(ROOT, 'Temp/SPLIT-OMEGA/same-sky.cjs');
const arg = (n, or) => { const i = process.argv.indexOf(n); return i < 0 ? or : process.argv[i + 1]; };
const commit = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'origin/main';
const id = execFileSync('git', ['rev-parse', commit], { cwd: ROOT, encoding: 'utf8' }).trim();
const kept = path.join(os.tmpdir(), 'hole-far-same', id);
fs.mkdirSync(kept, { recursive: true });
if (!fs.existsSync(path.join(kept, 'app'))) { execFileSync('git', ['archive', '-o', path.join(kept, 'a.tar'), id, 'app/lib'], { cwd: ROOT }); execFileSync('tar', ['-xf', 'a.tar'], { cwd: kept }); }
const all = [...fs.readFileSync(PLAYER, 'utf8').split('const SCENES = {')[1].split('\n};')[0].matchAll(/^ {2}'?([\w-]+)'?: \(L\)/gm)].map((m) => m[1]);
const names = arg('--only') ? arg('--only').split(',') : all;
if (!arg('--only') && names.length < 27) throw new Error(`only ${names.length} scenes found`);
const play = (name, root) => new Promise((done, fail) => { const c = spawn(process.execPath, ['--max-old-space-size=3000', PLAYER, '--scene', name, root]); let [o, e] = ['', '']; c.stdout.on('data', (d) => (o += d)); c.stderr.on('data', (d) => (e += d)); c.on('close', (code) => (code === 0 ? done(JSON.stringify(JSON.parse(o).prints)) : fail(new Error(`${name}: ${e.slice(-400)}`)))); });
let bad = 0, pictures = 0;
const one = async (name) => {
  const file = path.join(kept, `${name}.json`);
  if (!fs.existsSync(file)) { const [x, y] = [await play(name, kept), await play(name, kept)]; if (x !== y) throw new Error(`${name}: ${commit} does not agree with itself`); fs.writeFileSync(file, x); }
  const [a, b] = [JSON.parse(fs.readFileSync(file, 'utf8')), JSON.parse(await play(name, ROOT))];
  const at = a.length !== b.length ? 0 : a.findIndex((c, i) => c[0] !== b[i][0] || c[1] !== b[i][1]);
  pictures += a.length;
  if (at >= 0) { bad += 1; console.log(`RED  ${name}: first differs at picture ${at}: ${a[at]} | ${b[at]}`); } else console.log(`same ${name}: ${a.length}`);
};
const left = [...names];
const lane = async () => { for (let n = left.shift(); n !== undefined; n = left.shift()) await one(n).catch((e) => { bad += 1; console.log('RED  ' + e.message); }); };
Promise.all(Array.from({ length: Number(arg('--jobs', 4)) }, lane)).then(() => { console.log(bad === 0 ? `ALL THE SAME as ${commit}: ${pictures} pictures in ${names.length} scenes` : `${bad} of ${names.length} RED`); process.exitCode = bad === 0 ? 0 : 1; });

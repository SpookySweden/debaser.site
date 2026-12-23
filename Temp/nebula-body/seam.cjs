/* NEBULA BODY: straight seams in the rough sky round you: one picture at rest, made in several ways, and which of its tiles are on the screen. node Temp/nebula-body/seam.cjs <out folder> v=<way> [film options] */
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { spawnSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..', '..'), out = process.argv[2], v = process.argv[3].slice(2), to = fs.mkdtempSync(path.join(os.tmpdir(), 'nb-seam-'));
fs.mkdirSync(out, { recursive: true });
fs.cpSync(path.join(ROOT, 'app', 'lib'), path.join(to, 'app', 'lib'), { recursive: true });
const f = path.join(to, 'app/lib/backdrops/starfieldplus/nebula/live.ts');
let s = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const r = (a, b) => { if (s.split(a).length !== 2) throw new Error(`no place: ${a}`); s = s.replace(a, () => b); };
if (v.includes('long')) r('long: round && rough ? 1.4 : 1, patient', 'long: 1, patient');
if (v.includes('wide')) r('const EVEN = 0.3;', 'const EVEN = 0.9;');
if (v.includes('dots')) r('const ROUGH = 0.34;', 'const ROUGH = 0.55;');
r('  thread.look({ parts, frames: [...frames],', "  if (round) console.log(`ASKED ${v === held?.home ? 'home' : 'round'} rough ${rough} off ${c.off.toFixed(2)} wide ${now.wide.toFixed(2)} high ${now.high.toFixed(2)} focal ${now.camera.focal.toFixed(0)} looks ${now.camera.fx.toFixed(2)} ${now.camera.fy.toFixed(2)} ${now.camera.fz.toFixed(2)} tiles ${frames.map((t) => t.w).sort((p, q) => q - p).join(' ')}`);\n  thread.look({ parts, frames: [...frames],");
r('  takeHome(clouds, round, now);\n', "  takeHome(clouds, round, now);\n  { const g = globalThis as any; g.__k = (g.__k ?? 0) + 1; if (g.__k % 60 === 0 && round.shown !== null && !rolling(now)) console.log(`REST wide ${now.wide.toFixed(2)} high ${now.high.toFixed(2)} focal ${now.camera.focal.toFixed(0)} looks ${now.camera.fx.toFixed(2)} ${now.camera.fy.toFixed(2)} ${now.camera.fz.toFixed(2)} on the screen ${round.shown.a.tiles.filter((t) => facing(t, now)).map((t) => `${t.w}`).join(' ')}`); }\n");
fs.writeFileSync(f, s);
const q = spawnSync(process.execPath, [path.join(__dirname, 'film.cjs'), out, `name=${v}`, 'on=1', `tree=${to}`, 'pick=new', 'stars=in', 'every=14', 'cols=1', 'stills=385', 'lag=laptop', ...process.argv.slice(4)], { encoding: 'utf8', maxBuffer: 1 << 28 });
console.log(q.stdout.split('\n').filter((l) => /^(ASKED|REST)/.test(l)).join('\n'), q.stderr.slice(0, 800));

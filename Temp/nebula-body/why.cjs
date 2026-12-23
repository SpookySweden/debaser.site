/* NEBULA BODY: why the sky round you is late: the film's roll with a slow helper, and at every tenth picture near the entry what the asking hangs on. node Temp/nebula-body/why.cjs [lag=1.8] */
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { spawnSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..', '..'), to = fs.mkdtempSync(path.join(os.tmpdir(), 'nb-why-'));
fs.cpSync(path.join(ROOT, 'app', 'lib'), path.join(to, 'app', 'lib'), { recursive: true });
const f = path.join(to, 'app/lib/backdrops/starfieldplus/nebula/live.ts');
let s = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const a = '  for (const c of clouds) offs.set(c.stood.name, c.off);\n';
if (s.split(a).length !== 2) throw new Error('no place');
s = s.replace(a, () => a + "  { const g = globalThis as any; g.__n = (g.__n ?? 0) + 1; const m = round.members.filter(holdsGoal); const near = clouds.filter(holdsGoal).sort((p, q) => p.off - q.off)[0]; if (near !== undefined && near.off < 2.2 && g.__n % 8 === 0) console.log(`SKY t ${now.now.toFixed(2)} off ${near.off.toFixed(2)} ${rolling(now) ? 'rolling' : 'standing'} here ${round.here} shown ${round.shown === null ? 'none' : 'from ' + round.shown.a.off.toFixed(2)} risen ${round.risen.toFixed(2)} asked ${round.asked} waits ${round.waits !== null} all ${all} left ${left.length} of ${round.members.length} goal in ${m.length} nears ${held?.nears} looks ${thread.looks()} took ${round.took.toFixed(2)}`); }\n");
fs.writeFileSync(f, s);
const opt = process.argv.slice(2), r = spawnSync(process.execPath, [path.join(__dirname, 'film.cjs'), os.tmpdir(), 'name=why', 'on=1', `tree=${to}`, 'pick=new', 'stars=in', 'every=14', ...(opt.length ? opt : ['lag=1.8'])], { encoding: 'utf8', maxBuffer: 1 << 28 });
console.log(r.stdout.split('\n').filter((l) => l.startsWith('SKY')).join('\n'), r.stderr.slice(0, 600));

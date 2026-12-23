/* NEBULA BODY: why the sky round you is late: the film's roll with a slow helper, and at every tenth picture near the entry what the asking hangs on. node Temp/nebula-body/why.cjs [lag=1.8] */
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { spawnSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..', '..'), to = fs.mkdtempSync(path.join(os.tmpdir(), 'nb-why-'));
// (`at=<commit>`: the site's code as it was then.)
const at = process.argv.slice(2).find((a) => a.startsWith('at='))?.slice(3);
if (at === undefined) fs.cpSync(path.join(ROOT, 'app', 'lib'), path.join(to, 'app', 'lib'), { recursive: true });
else { const sh = (c) => { const q = spawnSync('bash', ['-c', c], { cwd: ROOT, encoding: 'utf8' }); if (q.status !== 0) throw new Error(q.stderr); }; sh(`git cat-file -e ${at}^{commit} 2>/dev/null || git fetch -q --depth 1 origin ${at}; git archive ${at} app/lib | tar -x -C '${to}'`); }
const f = path.join(to, 'app/lib/backdrops/starfieldplus/nebula/live.ts');
let s = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const a = '  for (const c of clouds) offs.set(c.stood.name, c.off);\n';
if (s.split(a).length !== 2) throw new Error('no place');
s = s.replace(a, () => a + "  { const g = globalThis as any; g.__n = (g.__n ?? 0) + 1; const m = round.members.filter(holdsGoal); const near = clouds.filter(holdsGoal).sort((p, q) => p.off - q.off)[0]; if (near !== undefined && (near.off < 1.6 || round.risen > 0) && g.__n % 8 === 0) console.log(`SKY t ${now.now.toFixed(2)} off ${near.off.toFixed(2)} ${rolling(now) ? 'rolling' : 'standing'} here ${round.here} shown ${round.shown === null ? 'none' : 'from ' + round.shown.a.off.toFixed(2)} risen ${round.risen.toFixed(2)} asked ${round.asked} waits ${round.waits !== null} all ${all} left ${left.length} of ${round.members.length} goal in ${m.length} nears ${held?.nears} looks ${thread.looks()} took ${round.took.toFixed(2)} drift ${round.drift.toFixed(1)} out ${round.out.toFixed(1)} dots ${round.shown === null ? 0 : round.shown.a.dots} IN ${round.members.map((c) => `${c.off.toFixed(1)}/${c.view.shown === null ? 'none' : 'own'}/${c.view.risen.toFixed(1)}/${c.view.asked ? 'asked' : '-'}/ready${c.view.ready.filter((x) => x !== null).length}/ahead${c.ahead ? 1 : 0}/cells${c.cells.toFixed(1)}`).join(' ')}`); }\n");
fs.writeFileSync(f, s);
const opt = process.argv.slice(2).filter((a) => !a.startsWith('at=')), r = spawnSync(process.execPath, [path.join(__dirname, 'film.cjs'), os.tmpdir(), 'name=why', 'on=1', `tree=${to}`, 'pick=new', 'stars=in', 'every=14', ...(opt.length ? opt : ['lag=1.8'])], { encoding: 'utf8', maxBuffer: 1 << 28 });
console.log(r.stdout.split('\n').filter((l) => l.startsWith('SKY')).join('\n'), r.stderr.slice(0, 600));

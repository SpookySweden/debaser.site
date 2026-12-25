/*
 * THE ONE SLOW RUN IN THREE (the laptop, 2026-12-24): the same short flight into a cloud and out, many times over, each in a process of its own, with everything written down that could make the parts nobody touched slower too.
 *   node Temp/NEBULA-LOOK/slow-run.cjs pc=1 mix=plain,held,held+tight,today+held,tight runs=20 [first=1] [burn=6] [after=14] [size=384x216] [cell=5] [galaxy=3] [cloud=3329552733] [quiet=1]     on the GAMING PC, alone
 * `mix`: what each run is, by turns. today: the old clouds. tight: little memory (young things 1 MB, all of it 300). held: `burn` made-up programs, each walking 16 MB, begin `after` seconds after the run does (a laptop that is quick at first and then held
 * back by heat or power: NEBULA BODY). held0: from the start.
 * A row a part: the untouched parts (middle / one in twenty), the clouds, tidying memory (ms a second), fast code thrown away (page and helper together), the helper's work, what others took. Then a line a second, with THE YARDSTICK (`roll.cjs`): the same sum and
 * the same walk through memory each time; slower too, and it is the machine. And the helper's first jobs, in their order.
 * At the end, for each kind of run: the slowest third beside the quickest, by the untouched parts.
 */
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { spawn, spawnSync } = require('node:child_process');
const opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
if (opt.burner !== undefined) { const v = new Float32Array(1 << 22).fill(0.5); let q = 1, s = 0; const go = () => { for (;;) { q = (Math.imul(q, 1664525) + 1013904223) | 0; const at = (q >>> 8) & (v.length - 1); s += v[at]; v[at] = s * 1e-9; } }; setTimeout(go, Number(opt.after) * 1000); return; }
if (os.hostname().toUpperCase() === 'SERVER') throw new Error('speed is never measured on SERVER');
const N = Number(opt.runs ?? 5), first = Number(opt.first ?? 1), mix = (opt.mix ?? 'plain').split(','), burn = Number(opt.burn ?? 6), after = Number(opt.after ?? 14), PARTS = ['rolling in', 'resting in it', 'rolling out'];
console.log(`${os.cpus()[0].model.trim()}, ${os.cpus().length} threads, node ${process.version}; ${N} runs: ${mix.join(', ')}; held: ${burn} programs from ${after} s on`);
const rows = [], mean = (v) => v.reduce((a, b) => a + b, 0) / Math.max(1, v.length);
for (let r = first; r < first + N; r += 1) {
  const kind = mix[(r - 1) % mix.length], has = (w) => kind.split('+').includes(w), which = has('today') ? 'today' : 'new', t0 = Date.now();
  const flags = ['--trace-deopt', ...(has('tight') ? ['--max-semi-space-size=1', '--max-old-space-size=300'] : ['--max-old-space-size=2500'])];
  const beside = has('held') || has('held0') ? Array.from({ length: burn }, () => spawn(process.execPath, [__filename, 'burner=1', `after=${has('held0') ? 0 : after}`], { stdio: 'ignore' })) : [];
  const file = path.join(os.tmpdir(), `slow-run-${process.pid}-${r}.txt`); fs.writeFileSync(file, '');
  const p = spawnSync(process.execPath, [...flags, path.join(__dirname, '..', 'nebula-body', 'roll.cjs'), `one=${which}`, `pc=1`, `size=${opt.size ?? '384x216'}`, `cell=${opt.cell ?? 5}`, `galaxy=${opt.galaxy ?? 3}`, `cloud=${opt.cloud ?? 3329552733}`, `bar=${opt.bar ?? 12}`, `marks=${file}`, `stand=${opt.stand ?? 1.5}`, `rest=${opt.rest ?? 1.5}`], { encoding: 'utf8', maxBuffer: 1 << 28, timeout: 180_000 });
  for (const b of beside) b.kill();
  const told = fs.readFileSync(file, 'utf8').split('\n'), lines = String(p.stdout).split('\n'), away = {}, names = {}, seconds = []; let part = 'before';
  fs.rmSync(file, { force: true });
  for (const l of told) {
    if (l.startsWith('MARK ')) { part = l.slice(5).trim(); continue; }
    if (l.startsWith('SECOND ')) { const q = /at (\S+) untouched (\S+) (\S+) clouds (\S+) yard (\S+) walk (\S+) tidying (\S+) helper (\S+)%/.exec(l); if (q) seconds.push({ part, at: q[1], rest: q[2], slow: q[3], clouds: q[4], yard: q[5], walk: q[6], tidy: q[7], helper: q[8] }); }
  }
  part = 'before';
  for (const l of lines) {
    if (l.startsWith('MARK ')) { part = l.slice(5).trim(); continue; }
    const q = /bailout \(kind: ([\w-]+), reason: ([^)]*)\).*?<JSFunction ([^ >(]*)/.exec(l); if (q === null) continue;
    away[part] = (away[part] ?? 0) + 1; if (part !== 'before') { const k = `${q[3] || 'nameless'} (${q[2]})`; names[k] = (names[k] ?? 0) + 1; }
  }
  const answer = told.find((l) => l.startsWith('SAID ')), said = answer === undefined ? null : JSON.parse(answer.slice(5));
  if (said === null) { console.log(`RUN ${r} ${kind}: no answer: ${String(p.stderr).trim().split('\n').slice(-3).join(' / ').slice(0, 400)}`); continue; }
  for (const name of PARTS) { const q = said[name]; if (q === undefined) continue; const mine = seconds.filter((s) => s.part === name && s.yard !== 'NaN'); const row = { r, kind, part: name, away: away[name] ?? 0, names, ...q, tidy: q.garbage * 1000, helper: (q.works[0] + q.works[2]) * 100, others: q.others * 100, yard: mean(mine.map((s) => Number(s.yard))), walk: mean(mine.map((s) => Number(s.walk))) }; rows.push(row);
    console.log(`RUN ${String(r).padStart(2)} ${kind.padEnd(11)} ${name.padEnd(13)} untouched ${q.rest.toFixed(2)} / ${q.restSlow.toFixed(2)}   clouds ${q.ours.toFixed(2)} / ${q.oursSlow.toFixed(2)}   whole ${q.mid.toFixed(2)} / ${q.slow.toFixed(2)}   yard ${row.yard.toFixed(3)} walk ${row.walk.toFixed(3)}   tidying ${row.tidy.toFixed(1)}   thrown away ${row.away}   helper ${row.helper.toFixed(0)}%   others ${row.others.toFixed(0)}%   free ${(q.free ?? 0).toFixed(1)} GB`); }
  if (opt.quiet !== '1') for (const s of seconds.slice(-34)) console.log(`   ${String(r).padStart(2)} ${s.at.padStart(5)} s ${s.part.padEnd(13)} untouched ${s.rest} ${s.slow}  clouds ${s.clouds}  yard ${s.yard} walk ${s.walk}  tidying ${s.tidy}  helper ${s.helper}%`);
  const jobs = []; let where = 'before'; for (const l of String(p.stderr).split('\n')) { if (l.startsWith('PART ')) where = l.slice(5, 12); const q = /^LOOKED (\d+) ms light (\d+) (\w+) dots (\d+) clouds (\d+) sides (\S+)/.exec(l); if (q && Number(q[1]) > 0) jobs.push(`${where === 'before' ? '' : where.trim() + ' '}${q[3]} ${q[1]}ms s${q[6]}`); }
  console.log(`JOBS ${String(r).padStart(2)} ${kind}: ${jobs.join(', ').slice(0, 900)}`);
  console.log(`RUN ${r} took ${((Date.now() - t0) / 1000).toFixed(0)} s; thrown away before the flight: ${away.before ?? 0}`);
}
for (const kind of new Set(rows.map((q) => q.kind))) for (const part of PARTS) {
  const v = rows.filter((q) => q.kind === kind && q.part === part).sort((a, b) => a.rest - b.rest), third = Math.max(1, Math.floor(v.length / 3)); if (v.length === 0) continue;
  const [quick, slow] = [v.slice(0, third), v.slice(-third)], say = (k, digits = 2) => `${mean(quick.map((q) => q[k] ?? 0)).toFixed(digits)} -> ${mean(slow.map((q) => q[k] ?? 0)).toFixed(digits)}`;
  console.log(`QUICK AND SLOW ${kind.padEnd(11)} ${part.padEnd(13)} untouched ${say('rest')} (all: ${v.map((q) => q.rest.toFixed(1)).join(' ')})   one in 20 ${say('restSlow')}   clouds ${say('ours')}   yard ${say('yard', 3)} walk ${say('walk', 3)}   tidying ${say('tidy', 1)}   thrown away ${say('away', 0)}   helper ${say('helper', 0)}%   others ${say('others', 0)}%   slow runs: ${slow.map((q) => q.r).join(' ')}`);
  if (part === 'rolling in' && v.length > 2) { const all = new Set([...quick, ...slow].flatMap((q) => Object.keys(q.names))), by = [...all].map((k) => [k, mean(quick.map((q) => q.names[k] ?? 0)), mean(slow.map((q) => q.names[k] ?? 0))]).sort((a, b) => Math.abs(b[2] - b[1]) - Math.abs(a[2] - a[1])).slice(0, 5); for (const [k, a, b] of by) console.log(`   thrown away ${k}: ${a.toFixed(1)} -> ${b.toFixed(1)}`); }
}
process.exit(0);

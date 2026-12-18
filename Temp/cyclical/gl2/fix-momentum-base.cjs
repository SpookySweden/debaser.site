const fs = require('fs');
const f = 'Temp/check-omega-event-momentum.cjs';
const raw = fs.readFileSync(f, 'utf8'); const crlf = raw.includes('\r\n'); let s = raw.replace(/\r\n/g, '\n');
const r = (a, b) => { if (s.split(a).length !== 2) throw new Error(a.slice(0, 70)); s = s.replace(a, b); };
r(`const BASE = 'eaf7d4d3'; // this branch's start: TODAY's sim.ts\n`, '');
r(`const old = spawnSync('git', ['show', \`\${BASE}:app/lib/backdrops/cyclical/sim.ts\`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 });
assert.equal(old.status, 0, 'git show of today\\'s sim.ts failed');
fs.writeFileSync(path.join(todayLib, 'backdrops', 'cyclical', 'sim.ts'), old.stdout);`,
`// TODAY (CYCLICAL 2026-12-18): the real sim.ts with only the carry-on's hook undone (the pulse read as \`realmPulse\`, no wave), so
// the comparison stays right as the rest of sim.ts changes (a pinned old sim.ts went stale as soon as main moved on).
{
  const todaySim = path.join(todayLib, 'backdrops', 'cyclical', 'sim.ts');
  const text = fs.readFileSync(todaySim, 'utf8');
  assert.ok(text.includes('realmGlow(real)') && /wave\\.strength = [^;]*;/.test(text), "sim.ts has the carry-on's hook (realmGlow(real), wave.strength)");
  fs.writeFileSync(todaySim, text.replace('realmGlow(real)', 'realmPulse(real)').replace(/wave\\.strength = [^;]*;/, 'wave.strength = 0;'));
}`);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');

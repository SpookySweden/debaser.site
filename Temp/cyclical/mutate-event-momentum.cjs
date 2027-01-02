// The event-momentum check, shown red: each plant breaks one promise in a copy of app/lib (the real files are never touched) and
// Temp/check-omega-event-momentum.cjs, pointed at the copy (MOMENTUM_LIB), must fail on it. Unplanted it must be green (run first).
//   node Temp/cyclical/mutate-event-momentum.cjs     (through heavy-step)
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 14 * 60_000).unref();

const ROOT = path.join(__dirname, '..', '..');
const CHECK = path.join(ROOT, 'Temp', 'check-omega-event-momentum.cjs');
const CYC = ['backdrops', 'cyclical'];
const read = (f) => fs.readFileSync(path.join(ROOT, 'app', 'lib', ...CYC, f), 'utf8').replace(/\r\n/g, '\n');

const PLANTS = [
  { file: 'momentum.ts', name: 'glow cuts off at half its cooling (stops dead)', from: ['  return c * c;\n}'], to: ['  return u < 0.5 ? c * c : 0;\n}'] },
  { file: 'momentum.ts', name: 'glow flickers up again while cooling', from: ['  return c * c;\n}'], to: ['  return c * c * (1 + 0.15 * Math.sin(u * 40));\n}'] },
  { file: 'momentum.ts', name: 'glow never ends (u >= 1 test dropped)', from: ['  if (u >= 1) return 0;\n  const c'], to: ['  const c'] },
  { file: 'momentum.ts', name: 'glow rise is not today\'s sine', from: ['Math.sin((Math.PI * into) / AFTER.rise);'], to: ['Math.sin((Math.PI * into) / (AFTER.rise * 1.1));'] },
  { file: 'momentum.ts', name: 'wave overshoots its reach and comes back', from: ['  return 1 - m * m * m;'], to: ['  return 1 - m * m * m + 0.2 * Math.sin(Math.PI * u);'] },
  { file: 'momentum.ts', name: 'wave speeds up (ease in)', from: ['  return 1 - m * m * m;'], to: ['  return u * u * u;'] },
  { file: 'momentum.ts', name: 'wave runs at one speed and stops dead', from: ['  return 1 - m * m * m;'], to: ['  return u;'] },
  { file: 'momentum.ts', name: 'stir strengthens again', from: ['  return m * m * rise;'], to: ['  return m * rise * (1 + 0.5 * Math.sin(u * 40)) * 0.6;'] },
  { file: 'momentum.ts', name: 'stir never stops (end test dropped)', from: ['  if (u >= 1) return 0;\n  const m = 1 - u;\n  const rise'], to: ['  const m = 1 - u;\n  const rise'] },
  { file: 'momentum.ts', name: 'stir pops in at full strength', from: ['  const rise = u >= AFTER.fadeIn ? 1 :'], to: ['  const rise = 1 ||'] },
  { file: 'sim.ts', name: 'carry-on cut at the pulse\'s own third of a second', from: ['into < SETTLE ? into : -1'], to: ['into < REALM.lasts ? into : -1'] },
  { file: 'sim.ts', name: 'wave never drawn (strength 0)', from: ['wave.strength = waveStrength(since);'], to: ['wave.strength = 0;'] },
  { file: 'sim.ts', name: 'wave never runs out (stays at the disc)', from: ['wave.run = waveRun(since);'], to: ['wave.run = 0;'] },
  { file: 'one-hole-map.ts', name: 'the wave is a ring, drawn in the empty too', from: ['            if (brightOf(was) === 0) continue;\n', 'lighter(was, OUTWARD.much * strength * near)'], to: ['', 'mix(was, WHITE, OUTWARD.much * strength * near)'] },
  { file: 'one-hole-map.ts', name: 'the light stands still', from: ['const at = d.r * (1 + reach * run);'], to: ['const at = d.r * (1 + reach * 0.3);'] },
  { file: 'sim.ts', name: 'glow stays on the clock of today\'s pulse (no carry-on)', from: ['return glowAt(sincePulse(nowMs));'], to: ['return realmPulse(nowMs);'] },
];

let bad = 0;
const run = (lib) => {
  const r = spawnSync(process.execPath, [CHECK], { cwd: ROOT, encoding: 'utf8', env: { ...process.env, ...(lib ? { MOMENTUM_LIB: lib } : {}) }, maxBuffer: 1 << 26 });
  const text = (r.stdout || '') + (r.stderr || '');
  const m = text.match(/AssertionError[^\n]*: ([^\n]+)/);
  return { ok: r.status === 0, tail: (m ? m[1] : text.trim().split('\n').slice(-1)[0] || '').slice(0, 140) };
};

const base = run(null);
console.log(`0. nothing broken: ${base.ok ? 'GREEN' : 'RED (wrong)'}`);
if (!base.ok) bad += 1;
PLANTS.forEach((p, i) => {
  const lib = path.join(ROOT, 'Temp', 'plant-lib');
  fs.rmSync(lib, { recursive: true, force: true });
  fs.cpSync(path.join(ROOT, 'app', 'lib'), lib, { recursive: true });
  const file = path.join(lib, ...CYC, p.file);
  let s = read(p.file);
  p.from.forEach((a, k) => {
    if (!s.includes(a)) throw new Error(`plant ${i + 1}: text not found: ${a.slice(0, 60)}`);
    s = s.split(a).join(p.to[k]);
  });
  fs.writeFileSync(file, s);
  const r = run(lib);
  console.log(`${i + 1}. ${p.name}: ${r.ok ? 'GREEN (the check missed it)' : 'RED'}${r.ok ? '' : ` (${r.tail})`}`);
  if (r.ok) bad += 1;
});
fs.rmSync(path.join(ROOT, 'Temp', 'plant-lib'), { recursive: true, force: true });
console.log(bad === 0 ? `all ${PLANTS.length} as expected` : `${bad} not as expected`);
process.exit(bad === 0 ? 0 : 1);

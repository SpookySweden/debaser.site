// MARK AND GO's check, shown red: each plant breaks one promise in a copy of mark-go.ts (the real file is never touched) and
// Temp/check-cyclical-markgo.cjs, pointed at the copy (MARKGO_SRC), must fail on it. Unplanted it must be green (run first).
//   node Temp/cyclical/mutate-markgo.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 10 * 60_000).unref();

const REAL = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'cyclical', 'mark-go.ts');
const CHECK = path.join(__dirname, '..', 'check-cyclical-markgo.cjs');
const SRC = fs.readFileSync(REAL, 'utf8').replace(/\r\n/g, '\n');

// `from` is a list of texts, each replaced (everywhere it occurs) by the same place in `to`.
const PLANTS = [
  { name: 'a click that flies (t starts moved)', from: ['return { mark: markOf(target, camera, w, h), leg, t: 0, pose: poseAt(leg, 0) };'], to: ['return { mark: markOf(target, camera, w, h), leg, t: 1, pose: poseAt(leg, 1) };'] },
  { name: 'a roll of none still advances t', from: ['if (!Number.isFinite(notches) || notches === 0) return now;'], to: ['if (!Number.isFinite(notches)) return now;\n  if (notches === 0) return Math.min(leg.rolls, now + 1);'] },
  { name: 'a turn past the cap (4 degrees a roll)', from: ['turnStep: (2.4 * Math.PI) / 180,'], to: ['turnStep: (2.4 * Math.PI) / 180,\n  // plant'] , extra: [['turnRolls = Math.ceil(angle / MARKGO.turnStep - 1e-12);', 'turnRolls = Math.ceil(angle / ((4 * Math.PI) / 180) - 1e-12);']] },
  { name: 'go before turn (moves from the first roll)', from: ['const gone = at - leg.turnRolls;'], to: ['const gone = at;'] },
  { name: 'a leg that does not give back (out steps are shorter)', from: ['return Math.min(leg.rolls, Math.max(0, now + notches));'], to: ['return Math.min(leg.rolls, Math.max(0, now + (notches < 0 ? notches * 0.9 : notches)));'] },
  { name: 'no stand-off (goes to the target)', from: ['const standOff = Math.min(distance, Math.max(named, MARKGO.clearRadii * radius));'], to: ['const standOff = 1e-9;'] },
  { name: 'the screen cap off (1.6x a roll)', from: ['rate: 1.2,'], to: ['rate: 1.6,'] },
  { name: 'turning the long way round', from: ['const angle = Math.atan2(sine, cosine);'], to: ['const angle = 2 * Math.PI - Math.atan2(sine, cosine);'] },
  { name: 'NaN for a target straight behind (no fallback axis)', from: ['axis = sine > 1e-9 ? [cx / sine, cy / sine, cz / sine] : [camera.ux, camera.uy, camera.uz];'], to: ['axis = [cx / sine, cy / sine, cz / sine];'] },
  { name: 'a sized body ignores its radii', from: ['MARKGO.clearRadii * radius'], to: ['0'] },
  { name: 'a clock in the planner', from: ['const at = Number.isFinite(t) ? Math.min(leg.rolls, Math.max(0, t)) : 0;'], to: ['const at = Number.isFinite(t) ? Math.min(leg.rolls, Math.max(0, t + Date.now() * 0)) : 0;'] },
  { name: 'a straight-ahead target still gets a turn', from: ['if (angle > 1e-9) {'], to: ['if (true) {'] },
  { name: 'the bracket in light-years uses the wrong scale', from: ['const ly = units * LY_PER_UNIT;'], to: ['const ly = units;'] },
  { name: 'an input is written to (the camera is turned in place)', from: ['const from = copyOf(camera);'], to: ['const from = camera as MarkCamera;'] , extra: [['const none = (): Leg =>', 'camera.x += 0; const none = (): Leg =>']] },
];

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'markgo-plant-'));
const run = (env) => spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, ...env } });
const first = (r) => (/AssertionError[^:]*: ([^\n]*)/.exec(r.stderr)?.[1] ?? r.stderr.split('\n').find((l) => l.trim()) ?? '').slice(0, 170);

let bad = 0;
let planted = 0;
try {
  const base = run({});
  console.log(`${base.status === 0 ? 'green' : 'RED  '}  unplanted: ${(base.stdout + base.stderr).split('\n').find((l) => l.trim()) ?? ''}`);
  if (base.status !== 0) bad += 1;
  for (const p of PLANTS) {
    let src = SRC;
    let missing = false;
    const pairs = p.from.map((f, i) => [f, p.to[i]]).concat(p.extra ?? []);
    // (The first plant's `to` for the turn cap is a harmless marker; the real change is in `extra`.)
    for (const [f, t] of pairs) {
      if (!src.includes(f)) missing = true;
      else src = src.split(f).join(t);
    }
    if (missing) {
      console.log(`MISSING ${p.name}: text not in the source`);
      bad += 1;
      continue;
    }
    planted += 1;
    const file = path.join(dir, 'mark-go.ts');
    fs.writeFileSync(file, src); // (the check resolves the copy's relative imports against the real folder)
    const r = run({ MARKGO_SRC: file });
    if (r.status === 0) bad += 1;
    console.log(`${r.status === 0 ? 'STILL GREEN' : 'red'}  ${p.name}: ${first(r)}`);
  }
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(bad === 0 ? `mutate-markgo: unplanted green, all ${planted} plants turned the check red` : `mutate-markgo: ${bad} problem(s)`);
process.exit(bad === 0 ? 0 : 1);

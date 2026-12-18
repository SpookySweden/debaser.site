// API-HEARTSEED's plants: each breaks one promise in a copy of heartseed.ts (the real file is never touched) and
// Temp/check-starfield-heartseed.cjs, pointed at the copy (HEARTSEED_SRC), must go red on it. Unplanted it must be green (run first).
//   node Temp/starfield/mutate-heartseed.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 14 * 60_000).unref();

const REAL = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'starfieldplus', 'heartseed.ts');
const CHECK = path.join(__dirname, '..', 'check-starfield-heartseed.cjs');
const src = fs.readFileSync(REAL, 'utf8').replace(/\r\n/g, '\n');

const PLANTS = [
  { name: "today's empty start (nothing seeded)", from: ['const n = Math.min(room, near.length);'], to: ['const n = 0;'] },
  { name: 'all places at one phase', from: ['g.phi[k] = v * Math.PI * 2;'], to: ['g.phi[k] = 1;'] },
  { name: 'a burst taken at the start (all just over the edge)', from: ['g.rho[k] = Math.max(edge * (1 + 1e-4), Math.min(reach, rhoAtShare(u, edge, reach, table)));'], to: ['g.rho[k] = edge * 1.002;'] },
  { name: 'a different seed gives the same state', from: ['const word = seedWord(seed);'], to: ['const word = seedWord(0);'] },
  { name: 'places spread evenly in distance (not the stream\'s density)', from: ['return Math.sqrt(Math.max(0, rho)) * beyond;'], to: ['return beyond;'] },
  { name: 'angles random, not stratified (sectors uneven)', from: ['const v = (sector[k] + hash01(word ^ 0x2545, k * 3 + 2)) / n;'], to: ['const v = hash01(word ^ 0x2545, k * 3 + 2);'] },
  { name: 'light starts at nothing (veils fade in)', from: ['g.light[k] = w.light;'], to: ['g.light[k] = 0;'] },
  { name: 'takes the farthest wisps, not the nearest', from: ['near.sort((a, b) => a.d - b.d || a.i - b.i);'], to: ['near.sort((a, b) => b.d - a.d || a.i - b.i);'] },
  { name: 'stillOff and places never laid out (no final frame)', from: ['moving nothing and taking nothing more.\n  return stepHeartGas(g, { ...params, dt: 0 });'], to: ['moving nothing and taking nothing more.\n  return g;'] },
  { name: 'writes to its input (sorts the caller\'s list)', from: ['const near: Array<{ i: number; d: number }> = [];'], to: ['(list as unknown as unknown[]).reverse();\n  const near: Array<{ i: number; d: number }> = [];'] },
  { name: 'only half the slots filled', from: ['const n = Math.min(room, near.length);'], to: ['const n = Math.min(room >> 1, near.length);'] },
  { name: 'height flattened to the plane', from: ['g.rise[k] = (hash01(word ^ 0x7f4a, k * 3 + 3) * 2 - 1) * HEARTGAS.height;'], to: ['g.rise[k] = 0;'] },
  { name: 'draws from Math.random', from: ['const word = seedWord(seed);'], to: ['const word = seedWord(seed) ^ Math.floor(Math.random() * 1e9);'] },
  { name: 'ignores the share', from: ['const room = Math.max(0, Math.min(most, Math.floor(most * share + 1e-9)));'], to: ['const room = most;'] },
];

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'heartseed-plant-'));
const run = (env) => spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, ...env } });
const first = (r) => (r.stderr.split('\n').find((l) => l.trim()) ?? '').slice(0, 150);
let bad = 0;
try {
  const b = run({});
  console.log(`${b.status === 0 ? 'green' : 'RED  '}  unplanted: ${b.stdout.trim().split('\n').pop()}`);
  if (b.status !== 0) { bad += 1; console.log(b.stderr); }
  PLANTS.forEach((p, i) => {
    let text = src;
    for (let k = 0; k < p.from.length; k += 1) {
      if (!text.includes(p.from[k])) { console.log(`BAD   plant ${i + 1} (${p.name}): text not found`); bad += 1; return; }
      text = text.split(p.from[k]).join(p.to[k]);
    }
    const file = path.join(dir, `plant-${i + 1}.ts`);
    fs.writeFileSync(file, text);
    const r = run({ HEARTSEED_SRC: file });
    const red = r.status !== 0;
    console.log(`${red ? 'caught' : 'MISSED'}  ${String(i + 1).padStart(2)} ${p.name}${red ? ': ' + first(r) : ''}`);
    if (!red) bad += 1;
  });
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(bad === 0 ? `all ${PLANTS.length} plants caught` : `${bad} problem(s)`);
process.exit(bad === 0 ? 0 : 1);

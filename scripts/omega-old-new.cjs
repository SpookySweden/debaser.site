#!/usr/bin/env node
/*
 * OMEGA'S SPEED, OLD AGAINST NEW (Luke, 2026-12-22: no speed test on SERVER). Both trees are timed on the SAME computer, in
 * turns, so the computer cancels out. Ask it through the queue, which gives it the Google computer (or the gaming PC, or the
 * laptop) alone:
 *
 *   node "<lane>\heavy-step.cjs" <GROUP> --old-new -- node scripts/omega-old-new.cjs <OLD commit> [--control]
 *
 *   <OLD commit>   what today's work is compared with (usually origin/main's sha)
 *   --control      old against old: how far two runs of the same code stand apart here. Run it beside any verdict.
 *   --places web,galaxy,star,world,ground,heart,handover (all)   --sizes 4 (DOT SIZE)   --rounds 6   --frames 240
 *   --detail high (the same number of dots in both; AUTO would hide a slowdown by drawing less)
 *
 * The old-against-new form of the home-only speed checks: the fall into a galaxy and a galaxy's frames
 * (check-cyclical-dive), the court round a giant hole (check-starfieldplus-grand). Red past 5% AND 0.15 ms on the middle
 * frame. Pure Node; the places are omega-fast-enough.cjs's. Needs git and the repository's packages.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync, execFileSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const ONE = path.join(__dirname, 'omega-fast-enough.cjs');
const argv = process.argv.slice(2);
const opt = (name, or) => { const i = argv.indexOf(name); return i < 0 ? or : argv.splice(i, 2)[1]; };
const places = opt('--places', 'web,galaxy,star,world,ground,heart,handover').split(',');
const sizes = opt('--sizes', '4').split(',').map(Number);
const rounds = Math.max(2, Number(opt('--rounds', 6)) || 6);
const frames = Number(opt('--frames', 240)) || 240;
const detail = opt('--detail', 'high');
const control = argv.includes('--control');
const old = argv.find((a) => !a.startsWith('--'));
if (!old) { console.log('say which OLD commit to compare with: node scripts/omega-old-new.cjs <commit> [--control]'); process.exit(2); }
if (os.hostname().toUpperCase() === 'SERVER') { console.log('speed is never measured on SERVER: ask it with heavy-step --old-new'); process.exit(2); }

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'omega-old-'));
// The old tree, file by file through git (the queue sends a step only where it knows every program it starts: node and git).
for (const file of execFileSync('git', ['ls-tree', '-r', '--name-only', old, '--', 'app/lib'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean)) {
  const to = path.join(tmp, file);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.writeFileSync(to, execFileSync('git', ['show', `${old}:${file}`], { cwd: ROOT, maxBuffer: 64 * 1024 * 1024 }));
}
const trees = { old: tmp, new: control ? tmp : ROOT };
const med = (v) => [...v].sort((a, b) => a - b)[v.length >> 1];
const run = (tree, place, size) => {
  const r = spawnSync(process.execPath, ['--max-old-space-size=2500', ONE, '--one', `${place}:${size}`, '--frames', String(frames), '--detail', detail, trees[tree]], { encoding: 'utf8', timeout: 5 * 60_000, env: process.env });
  try { return JSON.parse(r.stdout.trim().split('\n').pop()); } catch { throw new Error(`${tree} ${place}: ${String(r.stderr || 'no answer').split('\n').filter((l) => /rror/.test(l))[0] || 'stopped'}`); }
};
console.log(`OMEGA ${control ? 'CONTROL (old against old)' : 'old against new'}: ${old.slice(0, 8)} on ${os.hostname()}, ${os.cpus()[0].model.trim()}, ${rounds} rounds, DETAIL ${detail.toUpperCase()}`);
let bad = 0;
try {
  for (const place of places) for (const size of sizes) {
    const got = { old: [], new: [] };
    try {
      for (let n = 0; n < rounds; n += 1) for (const which of n % 2 ? ['new', 'old'] : ['old', 'new']) got[which].push(run(which, place, size));
    } catch (e) { bad += 1; console.log(`RED  ${place} ${size}: NOT MEASURED, ${e.message}`); continue; }
    const [a, b] = [med(got.old.map((x) => x.mid)), med(got.new.map((x) => x.mid))];
    const [a9, b9] = [med(got.old.map((x) => x.slow)), med(got.new.map((x) => x.slow))];
    const red = b - a > 0.15 && b > a * 1.05;
    if (red) bad += 1;
    console.log(`${red ? 'RED ' : 'ok  '} ${place.padEnd(8)} size ${size}: middle ${a.toFixed(2)} -> ${b.toFixed(2)} ms (${((b / a - 1) * 100).toFixed(1)}%), slow ${a9.toFixed(2)} -> ${b9.toFixed(2)}; each round ${got.old.map((x) => x.mid.toFixed(2)).join(' ')} | ${got.new.map((x) => x.mid.toFixed(2)).join(' ')}`);
  }
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
process.exit(bad ? 1 : 0);

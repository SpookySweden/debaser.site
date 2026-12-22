// Plants for check-omega-stretch-law (section 24's gear, 2026-12-19): each writes a copy of stretch.ts with one fault to
// Temp/stretch-law-plants/<name>.ts, runs the check against it (STRETCH_SRC) and wants the named claim to FAIL. Run from the repo: node Temp/stretch-law-plant.cjs
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const REPO = process.cwd();
const SRC = path.join(REPO, 'app', 'lib', 'backdrops', 'starfieldplus', 'stretch.ts');
const GEAR = /the gear: /;
const PLANTS = [
  // (The start not eased: the gear's speed turns a corner as you leave the framing.)
  ['gear-start-uneased', '  if (n < e) return (rate * n * n) / (2 * e);\n', '  if (n < e) return (rate * e) / 2 * (n / e);\n', GEAR],
  // (Already winding back at the framing: not the true width there.)
  ['gear-not-full-at-framing', '  return full <= 1 ? 1 : full ** (1 - gearAlong(n, rolls));', '  return full <= 1 ? 1 : full ** (1 - gearAlong(n + 0.2, rolls));', GEAR],
  // (Even steps of width instead of the same share a roll.)
  ['gear-linear', '  return full <= 1 ? 1 : full ** (1 - gearAlong(n, rolls));', '  return full <= 1 ? 1 : full - (full - 1) * gearAlong(n, rolls);', GEAR],
  // (The true width not on: the old 4.)
  ['width-four', 'export const SUN_WIDTH = SUN_TRUE;', 'export const SUN_WIDTH = 4;', /RATIOS as shipped/],
];
const dir = path.join(REPO, 'Temp', 'stretch-law-plants');
fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(dir, { recursive: true });
const text = fs.readFileSync(SRC, 'utf8').replace(/\r\n/g, '\n');
// (The check stops at its first failed claim, with a thrown assertion: the claim that failed is the first not printed ok.)
const CLAIMS = [...fs.readFileSync(path.join(REPO, 'Temp', 'check-omega-stretch-law.cjs'), 'utf8').matchAll(/^claim\('((?:[^'\\]|\\.)+)'/gm)].map((m) => m[1].replace(/\\'/g, "'"));
let bad = 0;
for (const [name, from, to, wanted] of PLANTS) {
  if (text.split(from).length !== 2) throw new Error(`${name}: anchor not found once`);
  const file = path.join(dir, `${name}.ts`);
  fs.writeFileSync(file, text.replace(from, () => to));
  const run = spawnSync(process.execPath, [path.join(REPO, 'Temp', 'check-omega-stretch-law.cjs')], { cwd: REPO, encoding: 'utf8', env: { ...process.env, STRETCH_SRC: file } });
  const passed = (run.stdout || '').split('\n').filter((l) => l.startsWith('  ok  ')).map((l) => l.slice(6));
  const stopped = CLAIMS.find((c) => !passed.includes(c));
  const why = (run.stderr || '').split('\n').find((l) => /Error|expected|!==/.test(l)) || '';
  const failed = stopped ? [`${stopped}: ${why.trim()}`] : [];
  const caught = run.status !== 0 && stopped !== undefined && wanted.test(stopped);
  if (!caught) bad += 1;
  console.log(`${caught ? 'RED (caught)' : 'GREEN (MISSED)'}  ${name}: ${(failed[0] || (run.stderr || '').split('\n').find((l) => l.trim()) || '').trim().slice(0, 200)}`);
}
fs.rmSync(dir, { recursive: true, force: true });
console.log(`stretch-law plants: ${PLANTS.length - bad} of ${PLANTS.length} red`);
process.exit(bad === 0 ? 0 : 1);

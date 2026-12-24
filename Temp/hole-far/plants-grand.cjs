/*
 * THE HOLE IS FAR: `check-starfieldplus-grand.cjs`'s claims about it seen red. Each fault is put into a copy of the compiled code, and the check pointed at
 * that copy must name the claim that owns it. After `npm run checks -- --names check-starfieldplus-grand.cjs` has compiled it (its speed is not asked here):
 *   node Temp/hole-far/plants-grand.cjs [part of a name]      four side by side, some two minutes
 */
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const ROOT = path.join(__dirname, '../..');
const FROM = path.join(ROOT, 'Temp/starfieldplus-grand-out');
/** [the fault, the compiled file, from, to, the claim that must say so] */
const PLANTS = [
  ['the hole at its old size', 'hole-far', 'hole.truly === undefined ? (0, grand_1.grandRadius)(hole.r) :', 'true ? (0, grand_1.grandRadius)(hole.r) :', /^(FAR|COURT):/m],
  ['half steps close in', 'framing', 'visit.heart.truly !== undefined || ', '', /^ROLLS: .*from arriving/m],
  ['as bright on both sides', 'grand', 'speed[b] = 0.75 *', 'speed[b] = 0 *', /^DISC: the side/m],
  ["the galaxy's stars changing over all at once at its edge", 'draw-behind', 'outside: wave,\n            heart', 'outside: wave > 0.1 ? 1 : 0,\n            heart', /^OUT:/m],
  ['nothing of it when come to', 'draw-behind', 'if (hole.truly !== undefined)\n        return', 'if (hole.truly !== undefined)\n        return 0 *', /^(OMEGA: come to|DISC:|ARRIVE:)/m],
];
const only = process.argv[2] ?? '';
const left = PLANTS.filter(([what]) => what.includes(only));
let bad = 0;
const one = async ([what, file, from, to, claim]) => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'grand-plant-'));
  fs.cpSync(FROM, out, { recursive: true });
  const at = path.join(out, 'backdrops', 'starfieldplus', `${file}.js`);
  const was = fs.readFileSync(at, 'utf8').replace(/\r\n/g, '\n');
  if (was.split(from).length !== 2) { bad += 1; console.log(`BAD ${what}: its line is not there once`); return; }
  fs.writeFileSync(at, was.replace(from, () => to));
  // (The compiled code finds its packages from here.)
  let said = '';
  await new Promise((done) => {
    const child = spawn(process.execPath, [path.join(ROOT, 'Temp/check-starfieldplus-grand.cjs'), out], { cwd: ROOT, env: { ...process.env, GRAND_TIMING: '0' } });
    for (const pipe of [child.stdout, child.stderr]) pipe.on('data', (d) => (said += d));
    child.on('close', done);
  });
  fs.rmSync(out, { recursive: true, force: true });
  const line = said.split('\n').find((l) => claim.test(l));
  if (line === undefined) bad += 1;
  console.log(line === undefined ? `BAD ${what}: ${said.slice(0, 400)}` : `RED ${what}: ${line.slice(0, 180)}`);
};
Promise.all(Array.from({ length: 4 }, async () => { for (let next = left.shift(); next !== undefined; next = left.shift()) await one(next); })).then(() => { console.log(bad === 0 ? 'EVERY FAULT SEEN' : `${bad} NOT SEEN`); process.exit(bad === 0 ? 0 : 1); });

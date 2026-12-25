/*
 * THE KEY TO THE HEART: the flight to a galaxy's great hole, flown whole in the site's own engine, every picture drawn and looked at (`Temp/KEY-HEART/flight.cjs`).
 * From outside its galaxy the view comes ten thousand million times nearer in ten seconds. How far outside one is went by the flight's time alone, so for four of them one stood in the
 * galaxy's heart while its light was drawn as wide as from outside: one flat ink over the whole screen, then black, then the ink again (live 24 to 25 December 2026).
 *   1. no ink but the page's own has more than an eighth of the screen in any picture (it was three quarters to all of it; the most now is a twelfth);
 *   2. the mean light never leaps by more than 15 of 255 from one picture to the next (it was 109 to 157; now 10 at the most, as a young galaxy's disc gives way);
 *   3. what is drawn is never farther out than the wheel has it from where one stands (the cause);
 *   4. and the view keeps its own pace: no picture turns or rolls it by more than 2.5 degrees (going by the place too, it rolled 15).
 * Flown from outside an old spiral, a young one and a giant, from beside a sun, and from outside but left on the way for a sun, in the middle of the ink.
 * Plants, in a copy of the code, each seen red at its own claims: the way by time alone (1, 2, 3); the view by the place as well (4).
 *   node Temp/check-omega-key-to-heart.cjs [--no-plants]
 */
'use strict';
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const SIZE = ['--w', '384', '--h', '216'];
const FLIGHTS = [
  ['--kind', 'spiral', '--f', '0.485'],
  ['--kind', 'spiral', '--f', '0.32'],
  ['--kind', 'giant', '--f', '0.485'],
  ['--kind', 'spiral', '--f', '0.485', '--from', 'sun'],
  ['--kind', 'spiral', '--f', '0.485', '--stop', '150', '--by', 'next'],
];
const MOST = { one: 1 / 8, leap: 15, over: 1e-6, turn: 2.5 };
const FILE = 'app/lib/backdrops/starfieldplus/framing.ts';
const PLANTS = [
  ['the way by time alone', 'if (visit.heart?.truly !== undefined && visit.arrive < 1) {', 'if (visit.arrive < 0) {', [1, 2, 3]],
  ['the view by the place as well', '      lag = view - outer.p;\n', '', [4]],
];

const fly = (args) => new Promise((done) => {
  let said = '';
  const child = spawn(process.execPath, [path.join(__dirname, 'KEY-HEART/flight.cjs'), ...SIZE, ...args, '--json']);
  child.stdout.on('data', (d) => (said += d));
  child.stderr.on('data', (d) => (said += d));
  child.on('close', () => {
    const line = said.split('\n').find((l) => l.startsWith('JSON '));
    done(line === undefined ? { broke: said.slice(-600) } : JSON.parse(line.slice(5)));
  });
});
/** What a flight breaks: [the claim, in words]. */
function wrong(is, left) {
  if (is.broke !== undefined) return [[0, `it could not be flown: ${is.broke}`]];
  const out = [];
  if (!left && !(is.arrived >= 1 && is.pictures > 300)) out.push([0, `it never came to the heart (${is.pictures} pictures, ${is.arrived})`]);
  if (is.one > MOST.one) out.push([1, `one ink over ${(is.one * 100).toFixed(0)}% of picture ${is.oneAt}`]);
  if (is.leap > MOST.leap) out.push([2, `the light leaps by ${is.leap.toFixed(0)} at picture ${is.leapAt}`]);
  if (is.over > MOST.over) out.push([3, `drawn ${is.over.toFixed(2)} farther out than the wheel has it there`]);
  if (is.turn > MOST.turn || is.roll > MOST.turn) out.push([4, `the view turns by ${is.turn.toFixed(1)} and rolls by ${is.roll.toFixed(1)} degrees in a picture`]);
  return out;
}
async function sideBySide(jobs, most) {
  const out = new Array(jobs.length);
  let next = 0;
  await Promise.all(Array.from({ length: most }, async () => { for (let k = next++; k < jobs.length; k = next++) out[k] = await jobs[k](); }));
  return out;
}

(async () => {
  let bad = 0;
  const trees = [];
  const jobs = FLIGHTS.map((args) => () => fly(args));
  if (!process.argv.includes('--no-plants')) for (const [n, [name, from, to]] of PLANTS.entries()) {
    const tree = path.join(__dirname, `key-heart-plant-${process.pid}-${n}`);
    trees.push(tree);
    fs.cpSync(path.join(ROOT, 'app/lib'), path.join(tree, 'app/lib'), { recursive: true });
    const code = fs.readFileSync(path.join(tree, FILE), 'utf8').replace(/\r\n/g, '\n');
    if (code.split(from).length !== 2) throw new Error(`the plant "${name}" finds no place in ${FILE}`);
    fs.writeFileSync(path.join(tree, FILE), code.replace(from, () => to));
    jobs.push(() => fly([...FLIGHTS[0], '--root', tree]));
  }
  try {
    const said = await sideBySide(jobs, Math.max(1, Math.min(4, os.availableParallelism())));
    FLIGHTS.forEach((args, n) => {
      const faults = wrong(said[n], args.includes('--stop'));
      if (faults.length > 0) bad += 1;
      const is = said[n];
      console.log(`${faults.length === 0 ? 'ok  ' : 'RED '} ${is.name ?? args.join(' ')}: ${faults.length === 0 ? `one ink ${(is.one * 100).toFixed(0)}% at most, light leaps ${is.leap.toFixed(1)}, turns ${is.turn.toFixed(1)}, rolls ${is.roll.toFixed(1)}` : faults.map(([c, w]) => `${c}. ${w}`).join('; ')}`);
    });
    said.slice(FLIGHTS.length).forEach((is, n) => {
      const [name, , , claims] = PLANTS[n];
      const seen = wrong(is, false).map(([c]) => c);
      const right = !seen.includes(0) && claims.every((c) => seen.includes(c));
      if (!right) bad += 1;
      console.log(`${right ? 'red ' : 'MISS'} plant "${name}": ${seen.length === 0 ? 'nothing broken' : `claims ${seen.join(', ')}`} (wanted ${claims.join(', ')})`);
    });
  } finally {
    for (const tree of trees) fs.rmSync(tree, { recursive: true, force: true });
  }
  console.log(bad === 0 ? 'check-omega-key-to-heart: all held' : `check-omega-key-to-heart: ${bad} wrong`);
  process.exit(bad === 0 ? 0 : 1);
})().catch((e) => { console.error(e.stack); process.exit(1); });

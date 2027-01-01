/*
 * What the block (`cyclical/block.ts`) costs, at DOT SIZE 5 on a 1920 by 1080 screen: making it, a frame at rest on the map, at rest
 * turned, turning, and with all of it let in. A frame is one step and one picture, in pure node; making it is the helper thread's
 * own work, from the cycle to the last galaxy. Never on SERVER:
 *   node "<lane>\heavy-step.cjs" <GROUP> --alone -- node Temp/omega-block-speed.cjs      (the laptop first)
 */
'use strict';
const os = require('node:os');
if (os.hostname().toUpperCase() === 'SERVER') {
  console.log('NOT RUN: speed is never measured on SERVER');
  process.exit(2);
}
const { block, sky } = require('./BLOCK/run.cjs');
const ms = () => Number(process.hrtime.bigint()) / 1e6;
const onlyPlain = process.argv.includes('--plain');
const share = (list, at) => [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * at))];
const e = block();
const { B, BLOCK, V } = e;
console.log(`${os.hostname()}, ${os.cpus()[0].model.trim()}, ${os.cpus().length} threads, node ${process.version}`);

const mb = () => process.memoryUsage().arrayBuffers / 2 ** 20;
const before = mb();
let most = 0;
const [making, placing] = [[], []];
for (const n of onlyPlain ? [424] : [424, 425, 426, 427]) {
  const handle = e.T.makeBlockHelper();
  const { reply } = handle({ id: 1, u: 0, n, spread: 0.5, f: 0.45, share: 1 });
  if (reply.type !== 'places') throw new Error(reply.message);
  making.push(reply.madeMs);
  most = Math.max(most, mb() - before);
  for (const f of [0.3, 0.45, 0.6]) placing.push(handle({ id: 1, u: 0, n, spread: 0.5, f, share: 1 }).reply.placedMs);
}
console.log(`making the block, four cycles, the first cold: ${making.map((t) => (t / 1000).toFixed(2)).join(', ')} s (up to ${most.toFixed(0)} MB of arrays just after)`);
console.log(`placing every galaxy (every two seconds, on the helper): ${share(placing, 0.5).toFixed(0)} ms, at most ${Math.max(...placing).toFixed(0)}`);

// (`--size 600x323`: his own window at 4 dots. `--plain`: without all twelve cuts turning, which no picture asks for.)
// (How deep it is is set here by hand; depth coming by itself is timed on its own.)
const QUICK = B.DEPTH.quick;
B.DEPTH.quick = 0;
const sized = process.argv.includes('--size') ? process.argv[process.argv.indexOf('--size') + 1].split('x').map(Number) : null;
const [w, h] = sized ?? [Math.ceil(1920 / 5), Math.ceil(1080 / 5)];
const solids = [{ x0: 0, y0: h - 21, x1: w, y1: h }];
const run = sky(e, { w, h, solids });
run.step(2);
run.act(BLOCK.on);
run.step(110);
run.draw();
e.made.quiet = true;
const b = B.blockOf(run.state);
const plain = sky(e, { w, h, solids, engine: V.surveyEngine });
plain.step(2);
plain.act('survey');
plain.step(110);
/** Frames timed one by one, after a warm-up; `set` before each. */
function time(name, one, set = () => undefined) {
  const took = [];
  for (let k = 0; k < 420; k += 1) {
    set(k);
    const from = ms();
    one.step(1);
    one.draw();
    if (k >= 120) took.push(ms() - from);
  }
  console.log(`| ${name} | ${share(took, 0.5).toFixed(1)} | ${share(took, 0.95).toFixed(1)} |`);
  return share(took, 0.5);
}
const at = (angle, cuts) => Object.assign(b, { angle, cuts, off: 1, spin: 0, turn: 0, way: null, rested: -1e9 });
/** (At rest the page draws its points one picture in fifteen; here, each time.) */
const afresh = () => {
  b.room.of = '';
};
console.log(`\n${w} by ${h} cells, ${b.places.places.count} galaxies off the first cut\n| a frame | middle ms | slow ms (1 in 20) |\n|---|---|---|`);
time('WHOLE as it is on the site', plain);
Object.assign(b, { angle: 0, cuts: 1, off: 0 });
time('on the map, the block on', run);
time('WHOLE again (the control)', plain);
for (const cuts of [2, 4, 12]) {
  Object.assign(b, { angle: 0, cuts, off: 0 });
  time(`on the map, ${cuts} cuts let in, at rest`, run);
}
Object.assign(b, { angle: 0, cuts: 12, off: 0 });
time('12 cuts in, the helper answering every two seconds', run, (k) => {
  if (k % 120 === 0) b.places = { ...b.places };
});
time('the sheet being made all the time', run, () => {
  if (b.sheetAt === b.places) b.places = { ...b.places };
});
for (const cuts of [1, 4, 12]) {
  Object.assign(b, { angle: 0, cuts, off: 0 });
  time(`the map slid by the hand, ${cuts} cut${cuts > 1 ? 's' : ''} in`, run, (k) => {
    run.env.pointer = { x: 60 + (k % 200), y: 80, down: k % 200 !== 199 };
  });
  run.env.pointer = null;
  run.step(30);
}
Object.assign(b, { angle: 0, cuts: 1.2, off: 0 });
time('depth coming in', run, (k) => {
  b.cuts = 1.2 + ((k % 300) / 300) * 5;
});
Object.assign(b, { angle: 0, cuts: 1, off: 0 });
time('WHOLE a third time', plain);
at(45, 1);
time('turned 45, as points at rest', run);
time('turned 45, as points, every picture drawn afresh', run, afresh);
time('turning', run, (k) => {
  if (k === 0) at(20, 1);
  b.turn = 1;
});
for (const cuts of [4, 6]) time(`turning, ${cuts} cuts in`, run, (k) => {
  if (k === 0) at(20, cuts);
  b.turn = 1;
});
b.turn = 0;
B.DEPTH.quick = QUICK;
Object.assign(b, { angle: 0, cuts: 1, off: 0, spin: 0, turn: 0, way: null, cut: null, bears: null, unread: true });
time('at rest, as the page has it: depth by itself', run);
time('turning, as the page has it', run, () => {
  b.turn = 1;
});
console.log(`(${b.cuts.toFixed(1)} cuts in)`);
b.turn = 0;
B.DEPTH.quick = 0;
if (!onlyPlain) {
  at(45, 12);
  time('all of it let in, at rest', run);
  time('all of it let in, every picture drawn afresh', run, afresh);
  time('all of it let in, turning', run, (k) => {
    if (k === 0) at(20, 12);
    b.turn = 1;
  });
}

// AT REST ON A CUT, drawn as a map of its own: a frame, and the few that take it, one by one (each is one the eye would catch).
b.turn = 0;
at(45, 1);
e.made.quiet = false;
const slow = [];
const rounds = onlyPlain ? 3 : 6;
for (let round = 0; round < rounds; round += 1) {
  Object.assign(b, { angle: 30 + round * 11, off: 1, rested: 0, sliced: null });
  const took = [];
  for (let k = 0; k < 90 && !(b.cut !== null && b.off <= 0); k += 1) {
    const [from, asked] = [ms(), e.made.placed.length];
    run.step(1);
    run.draw();
    // (What the helper thread does is not this thread's: its answers are worked out in place here, so their time is taken off.)
    took.push(ms() - from - e.made.placed.slice(asked).reduce((sum, one) => sum + one, 0));
  }
  slow.push([...took].sort((x, y) => y - x).slice(0, 3));
  if (round < rounds - 1) {
    b.turn = 1;
    run.step(3);
    b.turn = 0;
    for (let k = 0; k < 60 && b.cut !== null; k += 1) run.step(1);
  }
}
console.log(`\ntaking a cut, the three slowest frames of each time: ${slow.map((three) => three.map((one) => one.toFixed(0)).join('/')).join('  ')} ms`);
console.log(`the helper's answers: ${share(e.made.placed, 0.5).toFixed(0)} ms, at most ${Math.max(...e.made.placed).toFixed(0)}`);
console.log('| a frame | middle ms | slow ms (1 in 20) |\n|---|---|---|');
e.made.quiet = true;
time('at rest on a cut, as a map', run);

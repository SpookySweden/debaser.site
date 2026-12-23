// What a picture of the ground costs on this machine, old against new, in one run: a view a line, the middle picture and the slowest one in twenty (milliseconds). Each
// version lives in a thread of its own (in one, each spoils the other's compiled code) and they take turns, ten pictures each and never two at once, so whatever else the
// machine is doing falls on both alike. The tiles' baking is left out: on the site the helpers do it. Only the DIFFERENCE means anything here: Luke's laptop is timed on the laptop.
//   node Temp/terrain-readable/cost.cjs [low|high|all|kind:nth:height,...] [side,side,...]        with nothing else running
//     (The sun goes along with the view; NIGHT=1: it stays, and the flight goes on into the night.)
//     sides: off (the switch off: the ground as it was), on (as the files are), main (the ground as this lane found it), was (this lane at its first READY, 14559f84); or a plant of SIDES below
const { Worker, isMainThread, workerData, parentPort } = require('node:worker_threads');
const HIGH = [['temperate', 0, 1.3], ['temperate', 0, 1.5], ['temperate', 0, 2.2], ['ice', 1, 1.5], ['desert', 0, 1.5]];
const LOW = [['temperate', 0, 1.012], ['ice', 1, 1.005], ['temperate', 0, 1.03], ['desert', 0, 1.01]];
const SIZES = { 5: [384, 216], 4: [480, 270] };
const FRAMES = Number(process.env.FRAMES ?? 460);
const LAST = Number(process.env.LAST ?? 240);
const G = 'globe.ts';
/** The parts one at a time, to see what each costs (they change the picture; for timing only). */
const SIDES = {
  noclumps: [[G, 'function clumpsOf(s00: number, GW: number, SN: number): boolean {', 'function clumpsOf(s00: number, GW: number, SN: number): boolean {\n  if (SN > 0) return false;']],
  noparent: [[G, 'if (own < 1) {', 'if (own < -1) {']],
  nocast: [[G, 'const cast = read && cloudy ? v.weather : null;', 'const cast: Weather | null = null as Weather | null;']],
  coarse: [[G, ' && !(read && D - 1 > 0.7)', '']],
  noedge: [[G, 'if (read) kindsOf(s00, GW, SN, cliffHere);', 'if (read) KINDS.fill(b00);']],
  // (PAPER FAST: paper's samples so far apart, from everywhere. A side whose name begins with `paper` has the paper finish on.)
  paper5low: [['paper.ts', '(high < RISES_FROM ? 6 : 6)', '(high < RISES_FROM ? 5 : 6)']],
  paper5: [['paper.ts', '(high < RISES_FROM ? 6 : 6)', '(high < RISES_FROM ? 5 : 5)']],
  none: [],
};
if (isMainThread) {
  const which = process.argv[2] ?? 'all';
  const sides = (process.argv[3] ?? 'main,was,on').split(',');
  const views = which.includes(':') ? which.split(',').map((v) => v.split(':')).map(([kind, nth, away]) => [kind, Number(nth), Number(away)]) : which === 'low' ? LOW : which === 'high' ? HIGH : [...LOW, ...HIGH];
  const turn = new Int32Array(new SharedArrayBuffer(8));
  const got = sides.map(() => null);
  let left = sides.length;
  sides.forEach((side, n) => new Worker(__filename, { workerData: { side, n, of: sides.length, turn, views } }).on('message', (m) => {
    got[n] = m;
    left -= 1;
    if (left > 0) return;
    const say = (v) => v.toFixed(1).padStart(5);
    const at = (list, q) => list.slice().sort((a, b) => a - b)[Math.floor(list.length * q)];
    console.log('view'.padEnd(18), 'dot', sides.map((s) => s.padEnd(14)).join(' '), '(the middle / one in twenty)');
    got[0].forEach((_, k) => {
      const { view, dot } = got[0][k];
      console.log(`${view[0]} ${view[2]}`.padEnd(18), ` ${dot} `, got.map((g) => `${say(at(g[k].all, 0.5))} /${say(at(g[k].all, 0.95))} `.padEnd(14)).join(' '));
    });
    process.exit(0);
  }).on('error', (e) => { console.error(e); process.exit(1); }));
} else {
  const { side, n, of, turn, views } = workerData;
  const { load, fly, BEFORE } = require('./lib.cjs');
  const BAKE = 'const baked = warming ? 0 : bakeSome(';
  const L = load({ bare: true, rev: side === 'before' ? 'e260ae7e' : side === 'was' ? '14559f84' : side === 'main' ? BEFORE : undefined, plants: [...(SIDES[side] ?? []), ...(side.startsWith('paper') || side === 'before' ? [[G, '(now.bakeMs ?? 1), now.now ?? now0)', '(now.bakeMs ?? 1), now0)']] : []), [G, BAKE, 'const bakeFrom = performance.now();\n  const baked = warming ? 0 : bakeSome('], [G, 'const rest = restStep(ts, seen,', 'BAKED.ms = performance.now() - bakeFrom;\n  const rest = restStep(ts, seen,'], [G, 'let warming = false;', 'export const BAKED = { ms: 0 };\nlet warming = false;']] });
  L.FIN.READ.on = side !== 'off';
  if (side.startsWith('paper') || side === 'before') L.PAPER.on = true; // (PAPER LAND, paper.ts; its shadows' share a picture is measured by a real clock, as on the site.)
  const draw = L.T.terrainDraw;
  let all = [];
  let count = 0;
  // (turn[0]: whose go it is; a go is ten pictures.)
  const T = { ...L.T, terrainDraw: (...a) => {
    if (count % 10 === 0) { let t; while ((t = Atomics.load(turn, 0)) % of !== n) Atomics.wait(turn, 0, t); }
    const t = performance.now();
    const r = draw(...a);
    all.push(performance.now() - t - L.G.BAKED.ms);
    count += 1;
    if (count % 10 === 0) { Atomics.add(turn, 0, 1); Atomics.notify(turn, 0); }
    return r;
  } };
  const out = [];
  for (const view of views) for (const dot of (process.env.DOT ?? '5,4').split(',')) {
    all = [];
    const [W, H] = SIZES[dot];
    fly({ ...L, T }, { kind: view[0], nth: view[1], away: view[2], path: 'drag', frames: FRAMES, skip: 0, pace: 2, W, H, noon: process.env.NIGHT === undefined }, () => {});
    // (As many pictures from each, whatever its baking took: a go is always whole.)
    while (count % 10 !== 0) { count += 1; if (count % 10 === 0) { Atomics.add(turn, 0, 1); Atomics.notify(turn, 0); } }
    out.push({ view, dot, all: all.slice(-LAST) });
  }
  // (Done: its goes are passed on until the others are done too.)
  parentPort.postMessage(out);
  for (;;) { let t; while ((t = Atomics.load(turn, 0)) % of !== n) Atomics.wait(turn, 0, t); Atomics.add(turn, 0, 1); Atomics.notify(turn, 0); }
}

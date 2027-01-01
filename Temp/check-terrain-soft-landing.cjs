/*
 * SOFT LANDING: a fall onto a world meets no code of the ground's for the first time, and its pictures are the ones they were. No clock in it.
 *   node Temp/check-terrain-soft-landing.cjs            the claims
 *   node Temp/check-terrain-soft-landing.cjs --plants   each claim on a planted fault, which must turn it red
 * 1. PRACTISED: what of the ground's drawing (globe.ts, raycast.ts) runs for the first time in a fall at 384 x 216, in characters of its code: under
 *    LEAST on green, sand, ocean and ice (before: 59,000 on green).
 * 2. THE SAME: six kinds of world, a fall and a second after it, every picture cell for cell the one drawn with nothing
 *    practised (`WAS` in soft-landing/lib.cjs), and as many tiles asked for.
 * 3. ITS SHAPE: the sky's state keeps its shape from orbit to the ground (code made fast in orbit for reading it is still good below).
 * 4. EVERY KIND: the ground it practises on has every kind of land and water, land at level, middling and steep, and tiles of a true tile's shape.
 * 5. NOT FELT (SOFT LANDING 2): on the flight there at most one small picture in four, and all of them drawn before the ground shows; where the flight is cut
 *    short, at most two in any second of orbit; and once the wheel starts down, the rest within a second and a half.
 * Ran in processes of their own, three at once.
 */
const { spawn } = require('node:child_process');
const { createHash } = require('node:crypto');
const path = require('node:path');
const B = require('./soft-landing/lib.cjs');

const LEAST = 4000;
const PLANTS = {
  small: { claim: 'practised', kind: 'green', why: 'practised only on big screens, as it was', plants: [['globe.ts', '|| width * height <= EVERY_OTHER) return;', '|| width * height <= BIG_SCREEN) return;']] },
  flat: { claim: 'ground', kind: 'green', why: 'the practice ground is all grass, and level', plants: [['tiles.ts', '      s.biome[k] = biome;', '      s.biome[k] = 5;'], ['tiles.ts', 'const PRACTICE_STEEP = [0, 60, 8, 110, 25, 180];', 'const PRACTICE_STEEP = [0];']] },
  asks: { claim: 'same', kind: 'green', why: 'the practice draws the true world, and asks for its tiles', plants: [['globe.ts', '    drawOnce({ ...ts, rest: undefined }, w, cells,', '    drawOnce({ ...ts, rest: undefined, seen: TRUE_ONE?.seen ?? ts.seen }, TRUE_ONE?.w ?? w, cells,'], ['globe.ts', '  const wt = seen.tiles;\n', '  if (!warming) TRUE_ONE = { seen: ts.seen, w };\n  const wt = seen.tiles;\n'], ['globe.ts', 'let standIn:', 'let TRUE_ONE: { seen: Map<string, Seen>; w: World } | null = null;\nlet standIn:']] },
  often: { claim: 'seldom', kind: 'green', why: 'one a picture in orbit', plants: [['globe.ts', 'here: 30,', 'here: 1,']] },
  late: { claim: 'seldom', kind: 'green', why: 'nothing practised on the flight there', plants: [['globe.ts', 'there: 4,', 'there: 1e9,']] },
  bank: { claim: 'same', kind: 'ice', why: 'the practice leaves its inks behind', plants: [['globe.ts', '    TONE_INK.set(inks);\n', '']] },
  shape: { claim: 'shape', kind: 'green', why: 'TIME\'s ease begins as a whole number', plants: [['new-stars.ts', 'ease: 0.5,', 'ease: 1,']] },
};

const RUNS = {
  async practised(kind, plants, which) {
    const { Session } = require('node:inspector/promises');
    const s = new Session();
    s.connect();
    await s.post('Profiler.enable');
    await s.post('Profiler.startPreciseCoverage', { callCount: true, detailed: true });
    const p = await B.orbit({ kind, plants, which, settle: 170, flown: () => {} });
    /** Every character of a file that has run so far. */
    const ran = async () => {
      const { result } = await s.post('Profiler.takePreciseCoverage');
      return new Map(result.filter((f) => /terrain\/(globe|raycast)\.ts$/.test(f.url)).map((f) => {
        const parts = f.functions.flatMap((fn) => fn.ranges);
        const size = Math.max(...parts.map((x) => x.endOffset));
        const on = new Uint8Array(size);
        for (const x of parts.sort((a, b) => b.endOffset - b.startOffset - (a.endOffset - a.startOffset))) on.fill(x.count > 0 ? 1 : 0, x.startOffset, x.endOffset);
        return [path.basename(f.url), on];
      }));
    };
    const before = await ran();
    await B.fall(p, 2);
    const after = await ran();
    let first = 0;
    // (The counts begin afresh at each asking: what ran below and had not before.)
    for (const [file, on] of after) { const was = before.get(file); for (let i = 0; i < on.length; i += 1) if (on[i] === 1 && was?.[i] !== 1) first += 1; }
    return { first };
  },
  async same(kind, plants, which) {
    const p = await B.orbit({ kind, plants, which, helpers: false, even: true, settle: 0 });
    const prints = [];
    const keep = () => prints.push(createHash('sha1').update(new Uint8Array(p.pixels.buffer)).digest('hex').slice(0, 12));
    await B.play(p, 100, undefined, keep);
    await B.fall(p, 1.5, { each: keep });
    const wt = [...p.sky().terrain.seen.values()].pop().tiles;
    return { prints, tiles: wt.count, high: B.high(p) };
  },
  async shape(kind, plants, which) {
    const p = await B.orbit({ kind, plants, which });
    // (Asked of the engine itself; the words only it knows are read when --allow-natives-syntax is given, as it is here.)
    const quick = new Function('state', 'const f = (s) => s.ease * 1; %PrepareFunctionForOptimization(f); f(state); f(state); %OptimizeFunctionOnNextCall(f); f(state); return () => { f(state); return (%GetOptimizationStatus(f) & 16) !== 0; };')(p.sky());
    const before = quick();
    await B.fall(p, 1.5);
    return { before, after: quick() };
  },
};

RUNS.seldom = async (kind, plants, which) => {
  let drawn = 0;
  globalThis.__practised = () => (drawn += 1);
  const hook = ['globe.ts', '  const n = warmed;\n', '  const n = warmed;\n  globalThis.__practised();\n'];
  const told = [];
  const each = (p) => told.push({ drawn, shown: p.state.galaxy.terrain.seen.size > 0 });
  // (A flight of nine seconds, every picture of it drawn; no clock, no threads.)
  const p = await B.orbit({ kind, plants: [...plants, hook], which, helpers: false, even: true, settle: 0, flown: (_, q) => each(q) });
  await B.play(p, 30, undefined, () => each(p));
  const at = told.findIndex((t) => t.shown);
  const most = (list, long) => Math.max(...list.map((t, i) => (list[Math.min(list.length - 1, i + long)].drawn - t.drawn)));
  const flight = most(told.slice(0, at), 60);
  const left = told[told.length - 1].drawn - told[at - 1].drawn;
  const all = drawn;
  // (Another page, its flight hardly drawn: most of the practice is still to do when the ground shows.)
  drawn = 0;
  const q = await B.orbit({ kind, plants: [...plants, hook], which, helpers: false, even: true, settle: 0 });
  const up = [];
  await B.play(q, 200, undefined, () => { if (q.state.galaxy.terrain.seen.size > 0) up.push({ drawn }); });
  const start = drawn;
  let done = -1;
  await B.fall(q, 2, { each: (i) => { if (done < 0 && drawn === all) done = i; } });
  return { flight, left, all, start, orbit: most(up, 60), done };
};

RUNS.ground = async (kind, plants, which) => {
  const L = B.loader(which, plants);
  const TL = L('starfieldplus/terrain/tiles.ts');
  const { BIOME, BIOMES, isSea } = L('starfieldplus/terrain/biome.ts');
  // (Of the kinds worlds can have as the switches stand: those after SALT are the new lands' (`terrain/grown/`, NEW_KINDS), off; one switched on, and all are asked for.)
  const life = L('starfieldplus/terrain/grown/life.ts').GROWN, on = [L('starfieldplus/terrain/grown/by-rain.ts').GROWN.rain, life.on, life.dunes, life.thirst.on, L('starfieldplus/terrain/grown/dry.ts').GROWN.dry, L('starfieldplus/terrain/grown/reefs.ts').GROWN.reefs, L('starfieldplus/terrain/grown/seas.ts').GROWN.seas, L('starfieldplus/terrain/grown/deltas.ts').GROWN.deltas, ...Object.values(L('starfieldplus/terrain/planet.ts').NEW_KINDS)].some(Boolean);
  const kinds = on ? BIOMES : BIOME.SALT + 1;
  const wt = TL.practiceTiles({ eight: true }, 0);
  const steeps = Array.from({ length: BIOMES }, () => new Set());
  const child = TL.finest(wt, 0, 0.3, 0.3, 9, 1);
  for (const t of wt.roots) t.biome.forEach((b, k) => steeps[b].add(Math.round(Math.hypot(t.slope[k * 3], t.slope[k * 3 + 1], t.slope[k * 3 + 2]) / 40)));
  return { missing: steeps.slice(0, kinds).flatMap((x, b) => (x.size >= (isSea(b) ? 1 : 3) ? [] : [b])), deep: child.level, asked: wt.wanted.length, shape: Object.keys(child).join() === Object.keys(TL.makeTile(0, 0, 0, 0, null, true)).join() };
};

if (process.argv[2] === '--one') {
  const [, , , claim, kind, which, plant] = process.argv;
  RUNS[claim](kind, plant === undefined ? [] : PLANTS[plant].plants, which).then((r) => process.stdout.write(JSON.stringify(r), () => process.exit(0)), (e) => { console.error(e); process.exit(1); });
} else {
  const one = (...args) => new Promise((done, not) => {
    const c = spawn(process.execPath, [...(args[0] === 'shape' ? ['--allow-natives-syntax'] : []), __filename, '--one', ...args], { stdio: ['ignore', 'pipe', 'pipe'] });
    let [o, e] = ['', ''];
    c.stdout.on('data', (d) => (o += d));
    c.stderr.on('data', (d) => (e += d));
    c.on('exit', (code) => (code === 0 ? done(JSON.parse(o)) : not(new Error(e))));
  });
  /** One claim of one world: [whether it holds, what is said]. */
  const claims = {
    practised: async (kind, plant) => { const { first } = await one('practised', kind, 'new', ...plant); return [first < LEAST, `${first} characters of the ground's code run for the first time in a fall (under ${LEAST})`]; },
    same: async (kind, plant) => {
      const [a, b] = [await one('same', kind, 'old'), await one('same', kind, 'new', ...plant)];
      const at = a.prints.findIndex((x, i) => x !== b.prints[i]);
      const seen = new Set(a.prints).size;
      return [at < 0 && a.prints.length === b.prints.length && a.tiles === b.tiles && seen > 100 && a.high < 0.02, `${a.prints.length} pictures, ${seen} different, down to ${a.high.toFixed(4)}: ${at < 0 ? 'the same in every cell' : `picture ${at} differs`}; tiles ${a.tiles} and ${b.tiles}`];
    },
    shape: async (kind, plant) => { const r = await one('shape', kind, 'new', ...plant); return [r.before && r.after, `quick code for the sky's state: ${r.before ? 'good' : 'not good'} in orbit, ${r.after ? 'still good' : 'thrown away'} below`]; },
    seldom: async (kind, plant) => { const r = await one('seldom', kind, 'new', ...plant); return [r.all > 0 && r.flight <= 15 && r.left === 0 && r.orbit <= 2 && r.start < r.all && r.done >= 0 && r.done <= 90, `${r.all} small pictures; at most ${r.flight} in a second of the flight there, ${r.left} left when the ground shows; a flight cut short: at most ${r.orbit} in a second of orbit, ${r.start} drawn as the wheel starts, the last ${r.done} pictures after`]; },
    ground: async (kind, plant) => { const r = await one('ground', kind, 'new', ...plant); return [r.missing.length === 0 && r.deep === 9 && r.asked === 0 && r.shape, `kinds of ground not practised at three slopes: ${r.missing.join(' ') || 'none'}; its tiles go down to level ${r.deep}, ${r.asked} asked for, ${r.shape ? 'the shape of true ones' : 'NOT the shape of true ones'}`]; },
  };
  const planted = process.argv.includes('--plants');
  const jobs = planted
    ? Object.entries(PLANTS).map(([name, p]) => [p.claim, p.kind, [name], p.why])
    : [...['green', 'sand', 'ocean', 'ice'].map((k) => ['practised', k, []]), ...Object.keys(B.KINDS).map((k) => ['same', k, []]), ['shape', 'green', []], ['seldom', 'green', []], ['ground', 'green', []]];
  let bad = 0;
  const lane = async () => {
    for (let j = jobs.shift(); j !== undefined; j = jobs.shift()) {
      const [claim, kind, plant, why] = j;
      const [ok, says] = await claims[claim](kind, plant);
      if (ok === planted) bad += 1;
      console.log(`${ok ? 'green' : 'RED  '} ${claim} ${kind}: ${says}${why === undefined ? '' : `   <- planted: ${why}`}`);
    }
  };
  Promise.all([lane(), lane(), lane()]).then(() => {
    console.log(bad === 0 ? (planted ? 'EVERY PLANT WAS CAUGHT' : 'ALL GREEN') : `${bad} ${planted ? 'PLANTS WERE NOT CAUGHT' : 'CLAIMS RED'}`);
    process.exit(bad === 0 ? 0 : 1);
  }, (e) => { console.error(e); process.exit(1); });
}

// R12 PORTRAIT's check, shown red: each plant breaks one promise in a copy of portrait.ts, sim.ts, galaxy.ts, heart.ts, dive.ts, grains.ts or structure.ts (the real files
// are never touched) and Temp/check-starfieldplus-portrait.cjs, pointed at the copy, must fail on it. Unplanted it must be green
// (run first). Run: node Temp/omega-crowd/mutate-portrait.cjs [words of the plants wanted, by commas]
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { moved, pieces } = require('../omega-sim.cjs');
setTimeout(() => process.exit(3), 25 * 60_000).unref();

const ROOT = path.join(__dirname, '..', '..');
const OWN = (what) => path.join(ROOT, 'app', 'lib', 'backdrops', ['dive', 'grains', 'structure'].includes(what) ? 'cyclical' : 'starfieldplus', `${what}.ts`);
const CHECK = path.join(ROOT, 'Temp', 'check-starfieldplus-portrait.cjs');

/** File, name, then pairs of text, each changed at its first place. */
const PLANTS = [
  ['portrait', 'grains drawn at p 0', ['export const OUT_FROM = 0.2;', 'export const OUT_FROM = -0.2;']],
  ['portrait', 'thinning off', ['return Math.min(lit, ', 'return lit + 0 * Math.min(lit, ']],
  ['portrait', "the roll's sign flipped", ['return (portrait.endTilt - Math.PI', 'return -(portrait.endTilt - Math.PI']],
  ['portrait', "the roll's sign flipped in the camera", ['const [c, s] = [Math.cos(roll), Math.sin(roll)];', 'const [c, s] = [Math.cos(roll), -Math.sin(roll)];']],
  ['sim', 'aim left on the sun', ['const left = road ? 1 : 1 - aimOf(outside);', 'const left = 1;']],
  ['sim', 'the band not dimmed', ['portrait === null || rush ? 1 : 0, 1 - FAR_DIM', '1, 1 - FAR_DIM']],
  ['galaxy', "the band's glow not dimmed", ['if (grand.on && light > 0)', 'if (grand.on)'], ['strength * light;', 'strength;'], ['for (let y = light > 0 && !grand.on ? 0 : h;', 'for (let y = !grand.on ? 0 : h;'], ['strength * light;', 'strength;']],
  ['portrait', 'the near cut off', ['dx * dx + dy * dy + dz * dz < nearest', 'false']],
  ['portrait', 'the wave all at once', ['(wave - (rank[n] / 255) * WAVE_AT) / WAVE_FADE', 'wave / WAVE_FADE']],
  ['portrait', 'the view never rises', ['const RISE_PITCH = (50 * Math.PI) / 180;', 'const RISE_PITCH = (12 * Math.PI) / 180;']],
  ['portrait', 'the view stays up at the end', ['return up + (endPitchOf(portrait, side, most) - up) * settled(p);', 'return up;']],
  ['portrait', 'it rises on one side only', ['(side * RISE_PITCH - own)', '(-RISE_PITCH - own)']],
  ['portrait', 'the far end twice as near', ['(portrait.radius * focal) / Math.max(1, portrait.endCells)', '(portrait.radius * focal) / Math.max(1, portrait.endCells * 2)']],
  ['portrait', 'the sun followed lost in the dark', ['(wave > 0 ? SYSTEM_LEAST + SYSTEM_MORE * wave : 0)', '0']],
  ['sim', 'the far edge left where it was', ['STAGE_FAR * reach;', 'STAGE_FAR;'], ['farFade(gd / reach)', 'farFade(gd / state.span)']],
  ['portrait', 'the roll before the view is up', ['if (p <= RISE_TO) return 0;\n  return (portrait.endTilt', 'return (portrait.endTilt'], ['const settled = (p: number): number => ease(clamp01((p - RISE_TO) / (1 - RISE_TO)));', 'const settled = (p: number): number => ease(clamp01(p / 0.6));']],
  ['sim', 'a swallowed galaxy has grains', ['gasBody ? 1 : litShare(suns, coreOf(state.systems))', '1']],
  ['sim', 'an unlit galaxy is dark', ['gasBody ? 1 : litShare(', 'gasBody ? 0 : litShare(']],
  ['portrait', 'a swallowed galaxy shows gas', ['age === undefined && litShare', 'litShare']],
  ['body', 'its gas as bright as stars', ['[0.31, 0.4, 0.5, 0.58]', '[0.8, 0.9, 1, 1]']],
  ['body', 'its gas too faint to find', ['[0.31, 0.4, 0.5, 0.58]', '[0.04, 0.05, 0.06, 0.08]']],
  ['portrait', 'its gas whitens', ['const GAS_GATHER = 0.25;', 'const GAS_GATHER = 1;']],
  ['portrait', 'an unlit heart as bright', ['const GAS_HEART = 0.85;', 'const GAS_HEART = 0;']],
  ['sim', 'an unlit heart glows', ['knotOf(portrait, camera, wave) * (gas ? 1 - wave : 1)', 'knotOf(portrait, camera, wave)']],
  ['portrait', 'every one of its suns an ember', ['const EMBERS = 5;', 'const EMBERS = 99;']],
  // (Gone, 2026-12-22, dead since before the merge of that day: 'no embers', which the check allows since BODY (2026-12-11), and 'the band there too long', whose number draws nothing now: a galaxy with a body has no band.)
  ['sim', 'its gas seen from inside', ['wave > 0 && gasOnly', 'wave >= 0 && gasOnly'], ['const lit = veil * (gas ? emberOf(k < EMBERS || k === visiting, wave)', 'const lit = veil * (gas ? emberOf(k < EMBERS || k === visiting, 1)']],
  ['sim', 'some of its gas only', ['gasBody ? 1 : litShare(', 'gasBody ? 0.3 : litShare(']],
  ['sim', "a galaxy's age does nothing", ['1 - GRAIN_AGE * (state.age ?? 0)', '1'], ['cool: 0.5, fade: 0.55', 'cool: 0, fade: 0']],
  ['sim', 'a flight from outside jumps', ['outer.p = outer.from + (p - outer.from) * ease(visit.arrive);', 'outer.p = p;']],
  ['sim', 'back to the drift jumps', ['else if (visit === null) outer.p = outer.from * ease(Math.max(0, state.back / BACK_SECONDS));', 'else if (visit === null) outer.p = 0;']],
  ['sim', 'the drift stays outside', ['else if (visit === null) outer.p = outer.from * ease(Math.max(0, state.back / BACK_SECONDS));', 'else if (visit === null) outer.p = outer.from;']],
  ['portrait', 'the lights of a grain mixed up', ['[0.28, 0.5, 0.85]', '[0.85, 0.5, 0.28]']],
  ['portrait', 'uneven wheel steps', ['clamp01(Math.log(zoom / from) / Math.log(to / from))', 'clamp01((zoom - from) / (to - from))']],
  ['sim', 'the roll leaves the aim behind', ['if (roll !== 0) [asideX', 'if (roll > 9) [asideX'], ['state.w / 2 + asideX, state.h / 2 + asideY', 'state.w / 2 + asideX + roll * 20, state.h / 2 + asideY']],
  ['sim', 'no light gained in the sky', ['small: (gasBody ? GAS_GATHER : 1) * settled(state.outer.p)', 'small: 0']],
  ['galaxy', "the far galaxies' cores as bright as ever", ['0.75 * light)', '0.75)']],
  // (2026-12-22, THE GALAXY FROM OUTSIDE: a far galaxy beside it twice as bright, and the haze of the painted ones as it was.)
  ['galaxy', 'a far galaxy beside it twice as bright', ["dye(palette, 'white'), 0.75 * light)", "dye(palette, 'white'), 1.5 * light)"], ['(0.25 + 0.45 * k) * pale', '2 * (0.25 + 0.45 * k) * pale']],
  ['galaxy', "a painted galaxy's haze at its full ink from outside", ['(1 + 2 * light) / 3', '1']],
  ['galaxy', "the far galaxies' haze as bright as ever", ['k * 1.3 * light >', 'k * 1.3 >']],
  ['structure', 'every kind as big as a spiral', ['KIND_IDS.indexOf(kind) | (size << 8)', '1 | (size << 8)']],
  ['structure', 'a spiral no longer deep in', ["const long = kind === 'spiral' ? longOf(ZOOM.most) : 1;", 'const long = longOf(0);']],
  ['structure', 'every kind flat', ["flat: kind === 'spiral' ? SMUDGE.flat / long : 1", 'flat: SMUDGE.flat / long']],
  ['structure', "another patch's tilt", ['hash(CYCLICAL_SEED, 32, patch)', 'hash(CYCLICAL_SEED, 33, patch)']],
  ['structure', "the dot's tilt not passed on", ['?? 0, spec.tilt, spec.size, grains);', '?? 0, undefined, spec.size, grains);']],
  ['structure', "the dot's size not passed on", ['?? 0, spec.tilt, spec.size, grains);', '?? 0, spec.tilt, undefined, grains);']],
  ['dive', "a dot's galaxy has no portrait", ['holes, span, portrait, atlas:', 'holes, span, atlas:']],
  ['dive', 'home has no portrait', ['portrait: home.portrait, ', '']],
  ['dive', 'a galaxy made before what it is is said', ['  rememberGalaxy(seed, specOfDot(cosmos.cycle, cosmos.cycle.matter, dot, seed));\n  markVisited(seed);', '  markVisited(seed);'], ['  rememberGalaxy(seed, specOfDot(cosmos.cycle, cosmos.cycle.matter, dot, seed));\n  const place', '  const place']],
  ['heart', 'its white wide', ["Math.min(KNOT_WHITE, Math.max(1, knot * 0.4))", '3.3'], ['ox = -2; ox <= 2', 'ox = -3; ox <= 3']],
  ['heart', 'its white comes at once', ['const whole = risen * clamp01((KNOT_FROM - r) / (KNOT_FROM - KNOT_WHOLE));', 'const whole = 1;']],
  ['heart', 'its white does not wait for the wave', ['const whole = risen * clamp01(', 'const whole = clamp01(']],
  ['heart', 'no dark cell', ['knot >= KNOT_DARK ? black', 'knot >= 999 ? black']],
  ['heart', 'no gold past it', ['r + 2 + 8 * beacon, knot)', 'r + 2)']],
  ['sim', 'its gold comes at once', ['risen: portrait === null ? 1 : wave', 'risen: 1']],
  ['grains', 'they do not thin out', ['const t = (1 - out) / THIN;', 'const t = 1;']],
  ['grains', 'they stop short', ['const r = RADIUS.giant * g * way;', 'const r = 0.8 * RADIUS.giant * g * way;']],
  ['grains', 'a dwarf is round', ['const RAGGED = 0.45;', 'const RAGGED = 0;']],
  ['grains', 'those between lie on two lines', ['const turn = random() * Math.PI * 2;\n        const y = normal() * (h < 0.75', 'const turn = Math.floor(random() * 2) * Math.PI + Math.log(r / (400 * g)) / Math.tan(Math.PI / 10) + Math.PI / 2 + (random() - 0.5) * 0.9;\n        const y = normal() * (h < 0.75']],
  ['sim', 'the cross of the sun left stands over its galaxy', ['GLARE_CELLS, fallOf(stageR, k, gearG), shown);', 'GLARE_CELLS);']],
  ['sim', 'the bracket stays', ['pulledBack(state.visit, true) * (1 - wave);', 'pulledBack(state.visit, true);']],
  ['sim', 'the bracket goes at once', ['pulledBack(state.visit, true) * (1 - wave);', 'pulledBack(state.visit, true) * (wave > 0 ? 0 : 1);']],
  ['portrait', 'the far galaxies as bright as ever', ['const FAR_DIM = 0.6;', 'const FAR_DIM = 0;']],
  ['portrait', 'no light gained', ['const GATHER = 0.4;', 'const GATHER = 0;']],
  ['portrait', 'none of it white', ['const GATHER_WHITE = 0.45;', 'const GATHER_WHITE = 0;']],
  ['sim', "the heart's glow has no floor", ['state.heartKnot = knotOf(portrait, camera, wave) * (gas ? 1 - wave : 1);', 'state.heartKnot = 0;']],
  ['portrait', 'the glow there from the first', ['wave > 0 ? Math.max(KNOT_LEAST, (wave * KNOT_SHARE', 'wave >= 0 ? Math.max(KNOT_LEAST, (wave * KNOT_SHARE']],
  ['portrait', 'the glow all at once', ['(wave * KNOT_SHARE * portrait', '(KNOT_SHARE * portrait']],
];

const only = process.argv[2];
const JOBS = Math.max(1, Number(process.env.JOBS) || 4);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'portrait-plant-'));
const run = (env) => new Promise((done) => {
  const child = spawn(process.execPath, [CHECK], { env: { ...process.env, ...env } });
  let [stdout, stderr] = ['', ''];
  child.stdout.on('data', (d) => (stdout += d));
  child.stderr.on('data', (d) => (stderr += d));
  child.on('close', (status) => done({ status, stdout, stderr }));
});
/** The planted copy: one file, or for `sim` a folder of its pieces (it was split on 2026-12-22; the kit reads them all from beside SIM_SRC). */
function planted(what, swaps, n) {
  const at = path.join(dir, String(n));
  fs.mkdirSync(at);
  if (what === 'sim') {
    for (const f of pieces()) fs.copyFileSync(f, path.join(at, path.basename(f)));
    for (const [from, to] of swaps) {
      const [file, was, now] = moved(at, ['sim.ts', from, to]);
      const own = path.join(at, file);
      fs.writeFileSync(own, fs.readFileSync(own, 'utf8').replace(/\r\n/g, '\n').replace(was, () => now));
    }
    return path.join(at, 'sim.ts');
  }
  let text = fs.readFileSync(OWN(what), 'utf8').replace(/\r\n/g, '\n');
  for (const [from, to] of swaps) {
    if (!text.includes(from)) throw new Error(from);
    text = text.replace(from, () => to);
  }
  const plant = path.join(at, `${what}.ts`);
  fs.writeFileSync(plant, text);
  return plant;
}
let bad = 0;
let total = 0;
async function all() {
  const base = await run({});
  console.log(`${base.status === 0 ? 'green' : 'RED  '}  unplanted: ${(base.stdout + base.stderr).split('\n').find((l) => l.trim()) ?? ''}`);
  if (base.status !== 0) {
    bad += 1;
    return;
  }
  const todo = PLANTS.filter(([, name]) => !only || only.split(',').some((one) => name.includes(one)));
  total = todo.length;
  let next = 0;
  const work = async () => {
    while (next < todo.length) {
      const n = next++;
      const [what, name, ...swaps] = todo[n];
      let plant;
      try {
        plant = planted(what, swaps, n);
      } catch (e) {
        console.log(`MISSING ${what}: ${name}: ${e.message}`);
        bad += 1;
        continue;
      }
      const r = await run({ [`${what.toUpperCase()}_SRC`]: plant });
      const why = /AssertionError[^:]*: ([^\n]*)/.exec(r.stderr)?.[1] ?? r.stderr.split('\n').find((l) => l.trim()) ?? '';
      const red = r.status !== 0 && /AssertionError/.test(r.stderr);
      if (!red) bad += 1;
      console.log(`${red ? 'red' : r.status === 0 ? 'STILL GREEN' : 'FELL OVER'}  ${what}: ${name}: ${why.slice(0, 130)}`);
    }
  };
  await Promise.all(Array.from({ length: JOBS }, work));
}
all().catch((e) => {
  console.error(e);
  bad += 1;
}).finally(() => {
  if (only && total === 0) bad += 1; // (No plant by that name: nothing was shown.)
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(bad === 0 ? `mutate-portrait: unplanted green, all ${total} plants turned the check red` : `mutate-portrait: ${bad} problem(s)`);
  process.exit(bad === 0 ? 0 : 1);
});

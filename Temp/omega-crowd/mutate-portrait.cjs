// R12 PORTRAIT's check, shown red: each plant breaks one promise in a copy of portrait.ts, sim.ts, galaxy.ts, heart.ts, dive.ts or grains.ts (the real files
// are never touched) and Temp/check-starfieldplus-portrait.cjs, pointed at the copy, must fail on it. Unplanted it must be green
// (run first). Run: node Temp/omega-crowd/mutate-portrait.cjs [a word of the plants wanted]
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 25 * 60_000).unref();

const ROOT = path.join(__dirname, '..', '..');
const OWN = (what) => path.join(ROOT, 'app', 'lib', 'backdrops', what === 'dive' || what === 'grains' ? 'cyclical' : 'starfieldplus', `${what}.ts`);
const CHECK = path.join(ROOT, 'Temp', 'check-starfieldplus-portrait.cjs');

/** File, name, then pairs of text, each changed at its first place. */
const PLANTS = [
  ['portrait', 'grains drawn at p 0', ['export const OUT_FROM = 0.2;', 'export const OUT_FROM = -0.2;']],
  ['portrait', 'thinning off', ['return Math.min(lit, ', 'return lit + 0 * Math.min(lit, ']],
  ['portrait', "the roll's sign flipped", ['return (portrait.endTilt - Math.PI', 'return -(portrait.endTilt - Math.PI']],
  ['portrait', "the roll's sign flipped in the camera", ['const [c, s] = [Math.cos(roll), Math.sin(roll)];', 'const [c, s] = [Math.cos(roll), -Math.sin(roll)];']],
  ['sim', 'aim left on the sun', ['const left = 1 - aimOf(outside);', 'const left = 1;']],
  ['sim', 'the band not dimmed', ['set: fromSet }, 1 - wave);', 'set: fromSet }, 1);']],
  ['galaxy', "the band's glow not dimmed", ['for (let y = light > 0 ? 0 : h; y < h; y += 2)', 'for (let y = 0; y < h; y += 2)'], ['* strength * light;', '* strength;']],
  ['portrait', 'the near cut off', ['dx * dx + dy * dy + dz * dz < nearest', 'false']],
  ['portrait', 'the wave all at once', ['(wave - (rank[n] / 255) * WAVE_AT) / WAVE_FADE', 'wave / WAVE_FADE']],
  ['portrait', 'the view never rises', ['const RISE_PITCH = (50 * Math.PI) / 180;', 'const RISE_PITCH = (12 * Math.PI) / 180;']],
  ['portrait', 'the view stays up at the end', ['return up + (end - up) * settled(p);', 'return up;']],
  ['portrait', 'it rises on one side only', ['(side * RISE_PITCH - own)', '(-RISE_PITCH - own)']],
  ['portrait', 'the far end twice as near', ['(portrait.radius * focal) / Math.max(1, portrait.endCells)', '(portrait.radius * focal) / Math.max(1, portrait.endCells * 2)']],
  ['portrait', 'the sun followed lost in the dark', ['(wave > 0 ? SYSTEM_LEAST + SYSTEM_MORE * wave : 0)', '0']],
  ['sim', 'the far edge left where it was', ['STAGE_FAR * reach;', 'STAGE_FAR;'], ['depth / reach))', 'depth / span))']],
  ['portrait', 'the roll before the view is up', ['if (p <= RISE_TO) return 0;\n  return (portrait.endTilt', 'return (portrait.endTilt'], ['const settled = (p: number): number => ease(clamp01((p - RISE_TO) / (1 - RISE_TO)));', 'const settled = (p: number): number => ease(clamp01(p / 0.6));']],
  ['sim', 'an unlit galaxy has grains', ['litShare(count, state.systems.length)', '1']],
  ['sim', "a galaxy's age does nothing", ['1 - GRAIN_AGE * (state.age ?? 0)', '1']],
  ['sim', 'a flight from outside jumps', ['outer.p = outer.from + (p - outer.from) * ease(visit.arrive);', 'outer.p = p;']],
  ['sim', 'back to the drift jumps', ['else if (visit === null) outer.p = outer.from * ease(Math.max(0, state.back / BACK_SECONDS));', 'else if (visit === null) outer.p = 0;']],
  ['sim', 'the drift stays outside', ['else if (visit === null) outer.p = outer.from * ease(Math.max(0, state.back / BACK_SECONDS));', 'else if (visit === null) outer.p = outer.from;']],
  ['portrait', 'the lights of a grain mixed up', ['[0.28, 0.5, 0.85]', '[0.85, 0.5, 0.28]']],
  ['portrait', 'uneven wheel steps', ['clamp01(Math.log(zoom / from) / Math.log(to / from))', 'clamp01((zoom - from) / (to - from))']],
  ['sim', 'the roll leaves the aim behind', ['if (roll !== 0) [asideX', 'if (roll > 9) [asideX'], ['state.w / 2 + asideX, state.h / 2 + asideY', 'state.w / 2 + asideX + roll * 20, state.h / 2 + asideY']],
  ['dive', "a dot's galaxy has no portrait", ['holes, span, portrait, atlas:', 'holes, span, atlas:']],
  ['dive', 'home has no portrait', ['portrait: home.portrait, ', '']],
  ['dive', 'a galaxy made before what it is is said', ['  rememberGalaxy(seed, specOfDot(cosmos.cycle, cosmos.cycle.matter, dot, seed));\n  if (state.seed', '  if (state.seed']],
  ['heart', 'its white wide', ["Math.min(KNOT_WHITE, Math.max(1, knot * 0.4))", '3.3'], ['ox = -2; ox <= 2', 'ox = -3; ox <= 3']],
  ['heart', 'its white comes at once', ['const whole = risen * clamp01((KNOT_FROM - r) / (KNOT_FROM - KNOT_WHOLE));', 'const whole = 1;']],
  ['heart', 'its white does not wait for the wave', ['const whole = risen * clamp01(', 'const whole = clamp01(']],
  ['heart', 'no dark cell', ['knot >= KNOT_DARK ? black', 'knot >= 999 ? black']],
  ['heart', 'no gold past it', ['r + 2 + 8 * beacon, knot)', 'r + 2)']],
  ['sim', 'its gold comes at once', ['risen: portrait === null ? 1 : wave', 'risen: 1']],
  ['grains', 'they do not thin out', ['const t = (1 - out) / THIN;', 'const t = 1;']],
  ['grains', 'they stop short', ['const way = t ** 0.55;', 'const way = 0.8 * t ** 0.55;']],
  ['grains', 'a dwarf is round', ['const RAGGED = 0.45;', 'const RAGGED = 0;']],
  ['grains', 'those between lie on two lines', ['between ? random() * Math.PI * 2 :', 'between ? arm * Math.PI + Math.log(r / (400 * g)) / TAN + Math.PI / 2 + (random() - 0.5) * 0.9 :']],
  ['sim', 'the bracket stays', ['pulledBack(state.visit, true) * (1 - wave);', 'pulledBack(state.visit, true);']],
  ['sim', 'the bracket goes at once', ['pulledBack(state.visit, true) * (1 - wave);', 'pulledBack(state.visit, true) * (wave > 0 ? 0 : 1);']],
  ['sim', "the heart's glow has no floor", ['state.heartKnot = knotOf(portrait, camera, wave);', 'state.heartKnot = 0;']],
  ['portrait', 'the glow there from the first', ['wave > 0 ? Math.max(KNOT_LEAST, (wave * KNOT_SHARE', 'wave >= 0 ? Math.max(KNOT_LEAST, (wave * KNOT_SHARE']],
  ['portrait', 'the glow all at once', ['(wave * KNOT_SHARE * portrait', '(KNOT_SHARE * portrait']],
];

const only = process.argv[2];
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'portrait-plant-'));
const run = (env) => spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, ...env } });
let bad = 0;
let total = 0;
try {
  const base = run({});
  console.log(`${base.status === 0 ? 'green' : 'RED  '}  unplanted: ${(base.stdout + base.stderr).split('\n').find((l) => l.trim()) ?? ''}`);
  if (base.status !== 0) bad += 1;
  else
    for (const [what, name, ...swaps] of PLANTS) {
      if (only && !name.includes(only)) continue;
      total += 1;
      let text = fs.readFileSync(OWN(what), 'utf8').replace(/\r\n/g, '\n');
      const missing = swaps.find(([from]) => !text.includes(from));
      if (missing) {
        console.log(`MISSING ${what}: ${name}: "${missing[0]}"`);
        bad += 1;
        continue;
      }
      for (const [from, to] of swaps) text = text.replace(from, () => to);
      const plant = path.join(dir, `${what}.ts`);
      fs.writeFileSync(plant, text);
      const r = run({ [`${what.toUpperCase()}_SRC`]: plant });
      const why = /AssertionError[^:]*: ([^\n]*)/.exec(r.stderr)?.[1] ?? r.stderr.split('\n').find((l) => l.trim()) ?? '';
      const red = r.status !== 0 && /AssertionError/.test(r.stderr);
      if (!red) bad += 1;
      console.log(`${red ? 'red' : r.status === 0 ? 'STILL GREEN' : 'FELL OVER'}  ${what}: ${name}: ${why.slice(0, 130)}`);
    }
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(bad === 0 ? `mutate-portrait: unplanted green, all ${total} plants turned the check red` : `mutate-portrait: ${bad} problem(s)`);
process.exit(bad === 0 ? 0 : 1);

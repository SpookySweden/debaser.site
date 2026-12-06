// STARFIELDPLUS-3 step 5: fingerprints of SEQUENCES of drawings (every drawing hashed in turn), so AFTERGLOW 0 can be held to
// the step 4 sky dot for dot in motion, not only in one still. `node Temp/step5-prints.cjs <compiled dir> [afterglow]`.
// Kept in the repo (force-added, as the other Temp checks) because check-starfieldplus.cjs runs it, in a clean copy too.
// The step 4 prints the check holds AFTERGLOW 0 to (OLD_MOTION there) were made by compiling STARFIELDPLUS as it was at
// 153bacd8 (step 4, live) with the check's own tsc line into a scratch folder and running this file on it with no
// afterglow argument: `git worktree add <dir> 153bacd8`, the tsc line from Temp/r1130-41-check.sh with --outDir <out>, then
// `node Temp/step5-prints.cjs <out>`.
const path = require('node:path');
const crypto = require('node:crypto');
const OUT = path.resolve(process.argv[2] ?? 'Temp/starfieldplus-out');
const glow = process.argv[3] === '--stages-off' ? undefined : process.argv[3];
const ST = require(path.join(OUT, 'starfieldplus/sim.js'));
const { STARFIELD_PLUS_DEF } = require(path.join(OUT, 'starfieldplus/def.js'));
const K = require(path.join(OUT, 'knobs.js'));
const E = require(path.join(OUT, 'engine.js'));
// `--stages-off` (R1201-11): the far stages off, as the check holds the older pinned prints (a compiled engine from before
// the stages has no stages.js, and draws as before anyway).
if (process.argv.includes('--stages-off')) {
  try {
    require(path.join(OUT, 'starfieldplus/stages.js')).STAGES.on = false;
  } catch {
    // an engine from before the far stages
  }
  // And the weather (DESCENT push 5): its FOLLOW comes close enough to a planet to draw its clouds.
  try {
    require(path.join(OUT, 'starfieldplus/climate.js')).WEATHER.on = false;
  } catch {
    // an engine from before the weather
  }
  // And the ground (DESCENT push 7a): a close planet's night side gets its texture.
  try {
    require(path.join(OUT, 'starfieldplus/ground.js')).GROUND.on = false;
  } catch {
    // an engine from before the ground
  }
}
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
const [W, H] = [320, 180];
// Updated on purpose 2026-12-02 (R1201-34): STARFIELDPLUS now comes as POP on a 3 px grid; the pinned skies and every rule
// here are drawn from what it came as before, frozen as STARFIELD_PLUS_OLD_DEFAULTS.
// An engine compiled from before R1201-34 has no old defaults: its defaults were them.
const SD = require(path.join(OUT, 'starfieldplus/def.js')).STARFIELD_PLUS_OLD_DEFAULTS ?? STARFIELD_PLUS_DEF.defaults;
const env = () => ({ w: W, h: H, pointer: null, solids: [], random: () => 0.5 });

/** Steps `from` frames, then draws every `every`th step up to `to`, hashing every drawing into one print. */
function sequence(changes, from, to, every, act) {
  const v = K.parseValues(STARFIELD_PLUS_DEF, { ...SD, ...changes, ...(glow === undefined ? {} : { afterglow: Number(glow) }) });
  const st = ST.newStars(W, H);
  const px = new Uint32Array(W * H);
  const sha = crypto.createHash('sha1');
  for (let n = 1; n <= to; n += 1) {
    if (act && n === act.at) ST.actOn(st, act.name, v, env());
    ST.stepStars(st, v, env());
    if (n > from && n % every === 0) {
      ST.renderStars(st, v, px, palette);
      sha.update(Buffer.from(px.buffer));
    }
  }
  return sha.digest('hex').slice(0, 16);
}

const prints = [
  sequence({}, 600, 720, 1),
  sequence({ mode: 'rush' }, 900, 1080, 3),
  sequence({ ...STARFIELD_PLUS_DEF.looks.find((l) => l.id === 'pop').values }, 300, 420, 2),
  sequence({}, 0, 900, 1, { at: 10, name: 'follow' }).slice(0, 16),
];
console.log(JSON.stringify(prints));

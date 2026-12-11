// NEBULAE's check, shown red: each plant breaks one promise in a copy of nebulae.ts, clouds.ts or sim.ts (the real files are never
// touched) and Temp/check-starfieldplus-nebulae.cjs, pointed at the copy, must fail on it. Unplanted it must be green (run first).
// Run: node Temp/omega-crowd/mutate-nebulae.cjs [a word of the plants wanted]
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 25 * 60_000).unref();

const ROOT = path.join(__dirname, '..', '..');
const OWN = (what) => path.join(ROOT, 'app', 'lib', 'backdrops', ['clouds', 'structure'].includes(what) ? 'cyclical' : 'starfieldplus', `${what}.ts`);
const CHECK = path.join(ROOT, 'Temp', 'check-starfieldplus-nebulae.cjs');

/** The hook in sim.ts, from its comment to its end. */
function hookFirst(text) {
  const from = text.indexOf("  // OMEGA GRAND part 3: a galaxy's own nebulae");
  const to = text.indexOf('  for (let k = 0; k < count; k += 1) {', from);
  const at = text.indexOf('  if (portrait !== null && wave > 0) {\n    if (gas) drawGrains');
  if (from < 0 || to < 0 || at < 0) return null;
  return text.slice(0, at) + text.slice(from, to) + text.slice(at, from) + text.slice(to);
}

/** File, name, then pairs of text, each changed at its first place (or a function of the whole). */
const PLANTS = [
  ['nebulae', 'new: as bright from far outside as from within', ['const far = out <= look.radius ? 0 :', 'const far = out > 0 ? 0 :']],
  ['nebulae', "new: over the arms' stars from far outside", ['  starsShow = far;', '  starsShow = 0;']],
  ['nebulae', 'new: pale from far outside', ['hue -= Math.max(0, hue - 0.4) * far;', 'if (far > 0) [r0, g0, b0, r1, g1, b1] = [1, 1, 1, 1, 1, 1];'], ['const [r0, g0, b0, r1', 'let [r0, g0, b0, r1']],
  ['nebulae', 'new: brighter than the arms from far outside', ['const range = TONES + 2.2 * stain', 'const range = TONES - 2 * stain']],
  ['nebulae', 'new: gone from far outside', ['const STAIN = { light: 0.6, most: 0.26 }', 'const STAIN = { light: 0, most: 0 }']],
  ['nebulae', 'new: no hollow round its sun', ['if (hollow > 0 && dense > 0) {', 'if (hollow < 0 && dense > 0) {']],
  ['nebulae', "new: the hollow's edge unlit", ['edge * 0.75', '0']],
  ['nebulae', 'new: no hollow round a sun before it', ['const system = mine === null ? 0 :', 'const system = mine !== null ? 0 :']],
  ['nebulae', 'new: fog all round you', ['const CLEAR = 0.58', 'const CLEAR = 0']],
  ['nebulae', 'new: the stars drown in it', ['starsShow = Math.max(starsShow, 1 - smooth', 'Math.max(starsShow, 1 - smooth'], ['(1 - keep) * (1 - inside)', '(1 - keep)']],
  ['nebulae', 'never worked out again', ['turned + moved < KEEP.cells && rolled < KEEP.cells * 2', 'true']],
  ['nebulae', 'a turn of the view unnoticed', ['turned + moved < KEEP.cells', 'moved < KEEP.cells']],
  ['nebulae', 'a move of the view unnoticed', ['turned + moved < KEEP.cells', 'turned < KEEP.cells']],
  ['nebulae', 'a roll of the view unnoticed', [' && rolled < KEEP.cells * 2', '']],
  ['nebulae', "another galaxy's clouds drawn", ['k.clouds === clouds && ', '']],
  ['nebulae', 'kept for ever', ['times: 3, cells', 'times: 1e9, cells']],
  ['nebulae', 'never kept', ['look.keep === true && same', 'look.keep === true && false && same']],
  ['nebulae', 'the noise off', ['const table = cloudNoise();', 'const table = new Uint8Array(SIDE ** 3 * 2).fill(128);']],
  ['clouds', 'one seed for all', ['seeded((seed ^ 0x4e6b1d73) >>> 0)', 'seeded(0x4e6b1d73)']],
  ['clouds', 'another galaxy every time', ['seeded((seed ^ 0x4e6b1d73) >>> 0)', 'seeded(Math.floor(Math.random() * 1e9))']],
  ['clouds', 'off the arms', ['const turn = armAngle(arms, arm, r, g) + stray', 'const turn = random() * 6.28 + stray']],
  ['clouds', 'the arms wound the other way', ['const turn = armAngle(arms, arm, r, g) + stray', 'const turn = -armAngle(arms, arm, r, g) + stray']],
  ['clouds', 'too many of them', ['spiral: [14, 22]', 'spiral: [14, 30]']],
  ['clouds', 'none of them dark', ["n < lit + bluish ? 'blue' : 'dark'", "'blue'"]],
  ['clouds', 'far out of the plane', ['between(-60, 60)', 'between(-200, 200)']],
  ['clouds', 'one ink a cloud', ['inks: dress.inks', 'inks: [dress.inks[0], dress.inks[0], dress.inks[0]]']],
  ['sim', 'dark clouds drawn before the body', hookFirst],
  ['nebulae', 'a dark cloud hides nothing', ['const shade = smooth(0.12, 0.42, dense)', 'const shade = 0 * smooth(0.12, 0.42, dense)']],
  ['nebulae', 'a dark cloud hides everything', ['if (through > 0.015) {', 'if (dark) blot[j * gw + i] = 1;\n      if (through > 0.015) {']],
  ['nebulae', 'budget off', ['if (spent + cost > MOST_SAMPLES) continue;', '']],
  ['nebulae', 'the nearness of a cloud lost', ['const x = (fromX + deep * dx) * scale;', 'const x = deep * dx * scale;'], ['const right = dx * camera.rx + dy * camera.ry + dz * camera.rz;', 'const right = cloud.x * camera.rx + dy * camera.ry + dz * camera.rz;']],
  ['nebulae', 'nothing of it all round you', ['const haze = inside * HAZE;', 'const haze = 0;']],
  ['nebulae', 'as thick inside as out', ['const thin = 1 - (1 - WITHIN) * inside;', 'const thin = 1;']],
  ['nebulae', 'over the planets you are at', ['if (system > 4 && lift > THIN) {', 'if (system > 4 && lift > 9) {']],
  ['nebulae', 'the knob does nothing', ['const gain = 0.4 + look.thick;', 'const gain = 1;']],
  ['nebulae', 'NEBULAE 0 still draws', ['if (look.thick <= 0 || ', 'if (']],
  ['nebulae', 'they stay at the far end', ["smooth(1.5, 4, size / Math.max(1, look.endCells))", '1']],
  ['sim', 'they stir with motion off', ['clock: still ? 0 : state.t + state.heldT', 'clock: state.t + state.heldT']],
  ['sim', 'the old nine as well', ['if (portrait?.clouds === undefined || rush) drawNebulae', 'if (true) drawNebulae']],
  ['sim', 'the old nine gone', ['if (portrait?.clouds === undefined || rush) drawNebulae', 'if (false) drawNebulae']],
  ['nebulae', "a cloud's heart its own colour", ['const own = glow > 0.4 ? 0.7 *', 'const own = glow > 9 ? 0.7 *']],
  ['nebulae', "a sun's colour all through it", ['const own = glow > 0.4 ? 0.7 * smooth(0.4, 1, glow) * (0.4 + 0.6 * tint) : 0;', 'const own = 0.6;']],
  ['nebulae', 'a sun outside it lights it', ['const reach = cloud.r * 0.8;', 'const reach = cloud.r * 1.8;']],
  ['nebulae', 'the first sun and not the brightest', ['if (bright <= most || look', 'if (best >= 0 || look']],
  ['sim', "the suns' colours not handed on", ['suns: state.systems, sunColour: colourOfSun, sun: colourOfSun(visiting) === 0 ? null :', 'sun: true ? null :']],
  ['nebulae', 'the hole does not bend them', ['bend = past > 0 ? past / (past + hole.distance) : 0;', 'bend = 0;']],
  ['nebulae', 'the hole bends those before it', ['bend = past > 0 ? past / (past + hole.distance) : 0;', 'bend = 0.5;']],
  ['nebulae', "lit in the hole's dark", ['if (x === 0 && y === 0 && z === 0) shown = 0;', 'if (x === 9) shown = 0;']],
  ['sim', "the sky's bend not handed on", ['sky: grand.on ? {', 'sky: false ? {']],
];

const only = process.argv[2];
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nebulae-plant-'));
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
      const missing = swaps.find((s) => (typeof s === 'function' ? s(text) === null : !text.includes(s[0])));
      if (missing) {
        console.log(`MISSING ${what}: ${name}`);
        bad += 1;
        continue;
      }
      for (const s of swaps) text = typeof s === 'function' ? s(text) : text.replace(s[0], () => s[1]);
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
console.log(bad === 0 ? `mutate-nebulae: unplanted green, all ${total} plants turned the check red` : `mutate-nebulae: ${bad} problem(s)`);
process.exit(bad === 0 ? 0 : 1);

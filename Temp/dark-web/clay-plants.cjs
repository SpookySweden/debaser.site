// node clay-plants.cjs [--make] [part of a name]: check-omega-clay.cjs against the engine with one thing broken at a time; each must turn it red, and by the claim named. (On GitHub, never on SERVER: node scripts/fleet.cjs <GROUP> -- "node Temp/dark-web/clay-plants.cjs --make")
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const TEMP = path.join(__dirname, '..');
const from = path.join(TEMP, 'omega-clay-out');
const args = process.argv.slice(2);
if (args[0] === '--make') { args.shift(); spawnSync(process.execPath, [path.join(__dirname, 'make.cjs'), path.join(TEMP, '..'), from], { stdio: 'inherit' }); }
const DRAW = 'cyclical/darkweb-draw.js';
const WEB = 'cyclical/darkweb.js';
// (In two halves: it is a line for the engine and not one of this file's, which the queue would look for.)
const WEB_IN = ['req', 'uire("./darkweb")'].join('');
// Its name, the file, what is changed to what, which claim must see it, and its words.
const PLANTS = [
  ['still there after the first suns', DRAW, 'rails.f >= darkweb_1.CLAY.gone)', 'rails.f >= 0.5)', 1, 'as it is without the clay', [DRAW, 'f >= darkweb_1.CLAY.gone)', 'f >= 0.5)'], [DRAW, '1 - (0, cycle_1.ease)', '1.2 - (0, cycle_1.ease)']],
  ['begun under the opening', WEB, 'from: 0.08, full: 0.1', 'from: 0.06, full: 0.1', 1, 'its minutes are'],
  ['shipped switched on', WEB, 'clay: false', 'clay: true', 1, 'it ships switched off'],
  ['drawn though it is off', DRAW, '!darkweb_1.SIGNS.clay ||', '', 10, 'cell for cell', [WEB, 'if (exports.SIGNS.clay && notch', 'if (notch']],
  ['worked out though it is off', DRAW, 'if (!darkweb_1.SIGNS.clay ||', '(0, darkweb_1.layerOf)(cycle, rails, true); if (!darkweb_1.SIGNS.clay ||', 10, 'nothing of it is worked out'],
  ['a cell touched though it is off', DRAW, 'if (!darkweb_1.SIGNS.clay ||', 'if (rails.f > 0.4 && rails.f < 0.41) pixels[w * 40 + 40] = 0xff808080; if (!darkweb_1.SIGNS.clay ||', 10, 'cell for cell'],
  ['a picture stopped when it is switched on', DRAW, '(view.tick ?? 0) > 1', 'false', 10, 'no picture stops to make it'],
  ['a filament cell taken for good', 'cyclical/darkmatter.js', '(0, darkweb_draw_1.drawClay)(', 'if (darkweb_1.SIGNS.clay && rails.f > 0.32) pixels[w * 40 + 40] ^= 1; (0, darkweb_draw_1.drawClay)(', 1, 'without', ['cyclical/darkmatter.js', 'const darkweb_draw_1 =', `const darkweb_1 = ${WEB_IN}; const darkweb_draw_1 =`]],
  ['speckled, as a dither is', DRAW, 'light * shades + 0.5', 'light * shades + 0.5 + (Math.imul(i, 0x9e3779b1) >>> 28 < 3 ? 36 : 0)', 2, 'no dots on it'],
  ['full of holes', DRAW, 'if (up <= 0)', 'if (up <= 0 || ((i * 7919) >>> 3) % 3 !== 0)', 2, 'no speckle'],
  ['flat', DRAW, 'const nx = -slope * lean;', 'const nx = 0;', 2, 'many shades', [DRAW, 'const ny = -fall * lean;', 'const ny = 0;']],
  ['bright', DRAW, "'ash')", "'white')", 2, 'dull', [DRAW, "'sepia-paper')", "'white')"]],
  ['over the suns', DRAW, 'luma(had) > coat', 'false', 2, 'what shines keeps its ink'],
  ['dots shed into the dark', 'cyclical/darkmatter.js', '(0, darkweb_draw_1.drawClay)(', 'if (darkweb_1.SIGNS.clay) for (let i = 7; i < pixels.length; i += 211) if (pixels[i] === 0) pixels[i] = 0xff404040; (0, darkweb_draw_1.drawClay)(', 2, 'nothing new but the clay', ['cyclical/darkmatter.js', 'const darkweb_draw_1 =', `const darkweb_1 = ${WEB_IN}; const darkweb_draw_1 =`]],
  ['a tenth of the sky off the web', DRAW, 'const fromX = (view.cx +', 'const fromX = (view.cx + 0.1 +', 2, 'where the dark matter is'],
  ['lagging a drag', DRAW, 'const fromX = (view.cx +', 'const lag = (globalThis.lag ??= {}); const cx = lag.x ?? view.cx; lag.x = view.cx; const fromX = (cx +', 5, 'the same clay'],
  ['made at each reader\'s own moment', WEB, 'notch / exports.NOTCHES', 'notch / exports.NOTCHES + Math.random() * 1e-3', 5, 'the same clay'],
  ['one step drawn twice goes on', DRAW, 'if (view.tick !== risen.tick)', 'if (true)', 5, 'one step drawn twice'],
  ['all at once', DRAW, 'const aim = solidAt(rails.f) * there;', 'const aim = solidAt(rails.f) > 0 ? there : 0;', 6, 'a little a picture'],
  ['gone all at once', WEB, 'hold: 0.25', 'hold: 0.3195', 6, 'a little a picture'],
  ['twitching at rest', DRAW, 'const fromX = (view.cx +', 'const fromX = (view.cx + (view.tick % 2) / 300 +', 6, 'standing still'],
  ['there at any depth', 'cyclical/darkmatter.js', 'come * thinned(near, THINS), rails.f', 'come, rails.f', 7, 'none deep in', ['cyclical/darkmatter.js', 'if (Math.max(light, ringed) <= LEAST)', 'if (false)']],
  ['its switch does nothing', DRAW, '!darkweb_1.SIGNS.clay ||', '', 7, 'switch off', [WEB, 'if (exports.SIGNS.clay && notch', 'if (notch']],
  ['seen in HEAT', DRAW, "layers_1.SEEING.layer === 'heat'", 'false', 7, 'none in HEAT'],
  ['a whole layer in one picture after a jump', WEB, 'while (kept.first && !soon)', 'while ((kept.first || lost()) && !soon)', 8, 'never a whole layer'],
  ['its shape made whole in one picture', WEB, 'yield* shapeLayer(out);', 'for (const _ of shapeLayer(out));', 8, 'no picture stops to make it'],
  ['a picture stopped by a first jump into it', DRAW, '(view.tick ?? 0) > 1', 'false', 8, 'no picture stops to make it'],
  ['up at once after a jump', DRAW, 'rises: 0.05', 'rises: 1', 8, 'it comes up'],
  ['over the opening\'s colours', DRAW, '(only || ', '(', 9, "opening's colours have gone"],
];
let bad = 0;
for (const [name, file, a, b, claim, says, ...also] of PLANTS) {
  if (args[0] && !name.includes(args[0])) continue;
  const out = path.join(TEMP, 'omega-clay-plant');
  fs.rmSync(out, { recursive: true, force: true });
  fs.cpSync(from, out, { recursive: true });
  let planted = true;
  for (const [f, x, y] of [[file, a, b], ...also]) {
    const at = path.join(out, f);
    const was = fs.readFileSync(at, 'utf8');
    if (!was.includes(x)) planted = false;
    fs.writeFileSync(at, was.split(x).join(y));
  }
  if (!planted) { console.log(`NOT PLANTED  ${name}`); bad += 1; continue; }
  const run = spawnSync(process.execPath, [path.join(TEMP, 'check-omega-clay.cjs')], { env: { ...process.env, CLAY_OUT: out, CLAY_ONLY: String(claim) }, encoding: 'utf8' });
  const words = (run.stderr.match(/AssertionError[^:]*: (.*)/) ?? run.stderr.match(/Error: (.*)/) ?? [])[1] ?? '';
  const right = run.status !== 0 && words.includes(says);
  if (!right) bad += 1;
  console.log(`${right ? 'red, as it must be' : run.status === 0 ? 'STILL GREEN' : 'RED FOR ANOTHER REASON'}  ${name}: ${words}`);
}
fs.rmSync(path.join(TEMP, 'omega-clay-plant'), { recursive: true, force: true });
console.log(bad === 0 ? 'EVERY PLANT SEEN' : `${bad} NOT SEEN`);
process.exit(bad === 0 ? 0 : 1);

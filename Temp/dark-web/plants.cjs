// node plants.cjs: check-omega-darkweb.cjs against the engine with one thing broken at a time; each must turn it red, and by the claim named. (On GitHub, never on SERVER: node scripts/fleet.cjs DARK-WEB-2 -- "node Temp/dark-web/plants.cjs --make")
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const TEMP = path.join(__dirname, '..');
const from = path.join(TEMP, 'omega-darkweb-out');
if (process.argv[2] === '--make') spawnSync(process.execPath, [path.join(__dirname, 'make.cjs'), path.join(TEMP, '..'), from], { stdio: 'inherit' });
const PLANTS = [
  ['a lit cell painted over', 'cyclical/darkweb.js', 'if (pixels[i] !== 0)', 'if (pixels[i] !== 0 && i % 97 !== 0)', "keeps its ink"],
  ['a filament taken away under them', 'cyclical/sim.js', '(0, darkweb_1.drawBent)(', 'if (darkweb_1.SIGNS.bent) pixels[pixels.findIndex((c) => c !== 0)] = 0; (0, darkweb_1.drawBent)(', 'as it is without them'],
  ['the switch does nothing', 'cyclical/darkweb.js', '!exports.SIGNS.bent || ', '', 'switched off'],
  ['alight in the dark ages', 'cyclical/darkweb.js', 'from: 0.25, over: 0.08', 'from: 0.12, over: 0.02', 'the frame is as it is'],
  ['light added by bending', 'cyclical/darkweb.js', '- cut0)', '- cut0 * (bends ? 1.6 : 1))', 'as bright as it was'],
  ['light turned the wrong way', 'cyclical/darkweb.js', 'tx[i] = re[i];', 'tx[i] = -re[i];', "own thickness"],
  ['the layer a sixteenth of a universe off', 'cyclical/darkweb.js', '- 0.5 + rails_1.GW;', '- 0.5 + rails_1.GW + 16;', 'thick where the dots are'],
  ['dragged, an older picture', 'cyclical/darkweb.js', 'return lookBent(pixels, w, h, view, layer', 'return lookBent(pixels, w, h, { ...view, cx: view.cx - 0.004 }, layer', 'dragged, the first still one'],
  ["not made at its notch's own moment", 'cyclical/darkweb.js', 'notch / exports.NOTCHES', 'notch / exports.NOTCHES + Math.random() * 1e-4', null], // (since the clay, seen first by the frames of the dark ages)
  ['a whole layer in one picture after a jump', 'cyclical/darkweb.js', 'while (kept.first && !soon)', 'while ((kept.first || lost()) && !soon)', 'never a whole layer'],
  ['twitching at rest', 'cyclical/darkweb.js', 'const sky = skyOf();', 'const sky = skyOf(); if (rowTo - rowFrom < h) view = { ...view, cx: view.cx + (view.tick % 2) / 300 };', null],
  ['there at any depth', 'cyclical/sim.js', '(0, darkmatter_1.behindLight)(cycle)', '1', 'none at zoom 47'],
  ['one step drawn twice goes on', 'cyclical/darkweb.js', 'const again = view.tick === seen.tick;', 'const again = false;', 'one step drawn twice'],
  ['a layer moved on by the second drawing', 'cyclical/darkweb.js', 'const { layer } = seen;', 'const layer = again ? layerOf(cycle, rails, aim < WAITS.under) : seen.layer;', 'one step drawn twice'],
  ['coming up in bands', 'cyclical/darkweb.js', 'seen.risen >= 1 && Math.abs(seen.light - shown) < 0.05', 'true', 'in one light at a time'],
  ['back all at once', 'cyclical/darkweb.js', 'rises: 0.06', 'rises: 1', 'come up a little'],
];
let bad = 0;
const only = process.argv[2] === '--make' ? undefined : process.argv[2];
for (const [name, file, a, b, says] of PLANTS) {
  if (only && !name.includes(only)) continue;
  const out = path.join(TEMP, 'omega-darkweb-plant');
  fs.rmSync(out, { recursive: true, force: true });
  fs.cpSync(from, out, { recursive: true });
  const at = path.join(out, file);
  const was = fs.readFileSync(at, 'utf8');
  if (!was.includes(a)) { console.log(`NOT PLANTED  ${name}`); bad += 1; continue; }
  fs.writeFileSync(at, was.replace(a, () => b));
  const run = spawnSync(process.execPath, [path.join(TEMP, 'check-omega-darkweb.cjs')], { env: { ...process.env, DARKWEB_OUT: out }, encoding: 'utf8' });
  const words = (run.stderr.match(/AssertionError[^:]*: (.*)/) ?? run.stderr.match(/Error: (.*)/) ?? [])[1] ?? '';
  const right = run.status !== 0 && (says === null || words.includes(says));
  if (!right) bad += 1;
  console.log(`${right ? 'red, as it must be' : run.status === 0 ? 'STILL GREEN' : 'RED FOR ANOTHER REASON'}  ${name}: ${words}`);
}
fs.rmSync(path.join(TEMP, 'omega-darkweb-plant'), { recursive: true, force: true });
console.log(bad === 0 ? 'EVERY PLANT SEEN' : `${bad} NOT SEEN`);
process.exit(bad === 0 ? 0 : 1);

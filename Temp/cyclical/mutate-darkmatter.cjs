// CYCLICAL OMEGA's unseen dark matter, shown red (2026-12-11): each plant breaks one promise in a copy of the check's own
// compile (Temp/omega-darkmatter-out: run Temp/check-omega-darkmatter.cjs's compile line first), and the check must fail on
// it; with nothing broken it must pass.
//   node Temp/cyclical/mutate-darkmatter.cjs ["<name>|<name>"]      (only the plants whose name holds one of these)
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
setTimeout(() => process.exit(3), 60 * 60_000).unref();
const FROM = path.join(__dirname, '..', 'omega-darkmatter-out');
const TO = path.join(__dirname, 'darkmatter-plant-out');
const CHECK = path.join(__dirname, '..', 'check-omega-darkmatter.cjs');

const DM = 'cyclical/darkmatter.js';
const SIM = 'cyclical/sim.js';
const PLANTS = [
  { name: 'nothing broken' },
  { name: 'the grey is drawn', file: DM, from: "{ look: 'unseen' }", to: "{ look: 'goo' }" },
  { name: 'the bend pushes off the threads', file: DM, from: /bentX \+= slopeX \* size;\s*bentY \+= slopeY \* size;/, to: 'bentX -= slopeX * size; bentY -= slopeY * size;' },
  { name: 'the far light is always shifted', file: DM, from: 'if (steep > 1e-4) {', to: 'bentX += exports.HOW.shift * 0.2; if (steep > 1e-4) {' },
  { name: 'the far light at the dots\' own depth', file: DM, from: /\{ pace: 0\.7, power: 0\.45 \},\s*\{ pace: 0\.5, power: 0\.3 \}/, to: '{ pace: 1, power: 1 }, { pace: 1, power: 1 }' },
  { name: 'the far light as bright as a galaxy', file: DM, from: 'light: 0.5,', to: 'light: 1,' },
  { name: 'the far light on the galaxies', file: DM, from: 'if (crowded(pixels, w, h, x, (i - x) / w))', to: 'if (false)', also: ['if (mark[i] === 0 && (pixels[i] !== 0', 'if (false && (pixels[i] !== 0'] },
  { name: 'the far light one cell from a galaxy, zoomed in', file: DM, from: 'clearOf = near < 2.5 ? 1 : 2', to: 'clearOf = 1' },
  { name: 'the widest view as sparse as the rest', file: DM, from: 'more: 4, arc: 3', to: 'more: 0.5, arc: 1' },
  { name: 'the far light all goes on at once', file: DM, from: '(dealt(seed, lot, 11) & 255) >= over', to: '256 > over' },
  { name: 'a roll step all at once', file: DM, from: 'SETTLES.by);', to: '1);' },
  { name: 'a frame drawn twice steps twice', file: DM, from: 'if (at !== own.at)', to: 'if (true)' },
  { name: 'the far light all at once where it is no longer drawn', file: DM, from: 'if (light < FADES && (dealt(', to: 'if (light < 0 && (dealt(' },
  { name: 'the widest view not gathered', file: DM, from: '(-0.25 + 1.75 * pull -', to: '(0.4 -' },
  { name: 'the far light goes on into a galaxy', file: DM, from: 'const THINS = { from: 12, to: 36 }', to: 'const THINS = { from: 12, to: 460 }' },
  { name: 'the widest far light beside a galaxy', file: DM, from: /\(pixels\[i - 1\] !== 0 && mark\[i - 1\] === 0\)/g, to: 'false' },
  { name: 'the far light stays at POINT B', file: DM, from: 'Math.sqrt(field.outside)', to: '1' },
  { name: 'the sparks run while it is paused', file: SIM, from: 'momentOf(state) / Math.max(1, speed)', to: 'CYCLICAL_CLOCK_REAL++ * 400', also: ['"use strict";', '"use strict"; let CYCLICAL_CLOCK_REAL = 0;'] },
  // COSMOLOGY.md C3, C4, C5 (2026-12-12): the vaults are not drawn, the opening never black, the old holes in their colours.
  { name: 'the sealed vaults drawn', file: DM, from: 'WELLS = { on: false }', to: 'WELLS = { on: true }' },
  { name: 'a black disc at every heart', file: DM, from: '(d < 5 ? 1.1 * heart : 0)', to: '(d < 4 ? -9 : 0)' },
  { name: 'today\'s opening floor: black at the bounce', file: DM, from: /const floor = flight < 1 \? \(0, engine_1\.mix\)\(dusk, white, [^:]*:/, to: 'const floor = flight < 1 ? BLACK :' },
  { name: 'the not-made path shows the floor alone', file: DM, from: 'if (step === 0 || step <= bloomStep[c])', to: 'if (true)' },
  { name: 'one old hole missing from the infant sky', file: DM, from: '.map((hole) => ({ x: hole.qx, y: hole.qy }));', to: '.map((hole) => ({ x: hole.qx, y: hole.qy })).filter((_, k) => k !== 1);' },
  { name: 'the rings by the cycle clock', file: DM, from: '((clock / exports.OPENING.rings)', to: '((rails.f * 3.6e6 / exports.OPENING.rings)' },
  // The collapse's colour (Luke, 2026-12-12: "can it vary and also sometimes be yellow or orange"): dealt by the cycle.
  { name: 'the collapse one colour always', file: DM, from: 'return run[cycle.n - block * size];', to: "return 'blue';" },
  { name: 'the collapse colour from the wall clock', file: DM, from: 'return run[cycle.n - block * size];', to: 'return run[Math.floor(Date.now() / 1000) % size];' },
  { name: 'the collapse tint ignored', file: DM, from: "const ramp = tint === 'many' ? null", to: 'const ramp = true ? null' },
  { name: 'the calm rings run', file: DM, from: 'const flow = calm ? 0 :', to: 'const flow = false ? 0 :' },
  { name: 'the opening in reduced motion: none', file: DM, from: /if \(rails\.f < exports\.OPENING\.gone\)\s*drawOpening\(/, to: 'if (!still && rails.f < exports.OPENING.gone) drawOpening(' },
  { name: 'the colour stays too long', file: DM, from: 'gone: 0.08', to: 'gone: 0.12' },
  { name: 'the holes appear in place with no flight', file: DM, from: 'const flight = calm ? 1 :', to: 'const flight = true ? 1 :' },
  { name: 'the motes and the knot in white', file: DM, from: /const full = holes === null \? \[\] : holes\.inks\.map\(\(k\) => [^;]*;/, to: 'const full = holes === null ? [] : holes.inks.map(() => (0, engine_1.dye)(palette, \'white\'));' },
  { name: 'the point goes out', file: DM, from: 'pixels[at] = white;', to: '', also: [/pixels\[i\] = ink;\s*return;/, 'return;'] },
  { name: 'the end does not draw in', file: DM, from: 'const fall = FALL[step];', to: 'const fall = 1;' },
  { name: 'the opening comes in one colour', file: DM, from: 'inks.push(best);', to: 'inks.push(0);' },
  { name: 'the ending in reduced motion', file: DM, from: /if \(still\)\s*return;/, to: '' },
  { name: 'the pour pops in whole', file: DM, from: 'handover: 36', to: 'handover: 1' },
  { name: 'calm makes nothing ahead', file: DM, from: /if \(next !== null\)\s*pourOf\(next, still/, to: 'if (next !== null && !still) pourOf(next, still' },
  { name: 'the opening floor on the theme\'s ground', file: DM, from: "(0, engine_1.dye)(palette, 'nigrosine'), ground, clock, still)", to: "groundGiven === 0 ? (0, engine_1.dye)(palette, 'nigrosine') : groundGiven, ground, clock, still)" },
  { name: 'the opening is not made ahead', file: DM, from: /if \(next !== null\)\s*pourOf\(next, still \? exports\.OPENING\.late : exports\.OPENING\.spare\);/, to: '' },
];

const only = process.argv[2] ? process.argv[2].split('|') : null;
const wanted = PLANTS.filter((p) => only === null || only.some((o) => p.name.includes(o)));
const put = (text, from, to, name) => {
  const next = text.replace(from, () => to);
  if (next === text) throw new Error(`mutate-darkmatter: nothing to break for "${name}"`);
  return next;
};
function run(p, k) {
  const out = path.join(TO, String(k));
  fs.rmSync(out, { recursive: true, force: true });
  fs.cpSync(FROM, out, { recursive: true });
  if (p.file) {
    const file = path.join(out, p.file);
    let text = put(fs.readFileSync(file, 'utf8'), p.from, p.to, p.name);
    if (p.also) text = put(text, p.also[0], p.also[1], p.name);
    fs.writeFileSync(file, text);
  }
  return new Promise((done) => {
    const child = spawn(process.execPath, [CHECK], { env: { ...process.env, DARKMATTER_OUT: out }, stdio: ['ignore', 'pipe', 'pipe'] });
    let said = '';
    child.stdout.on('data', (d) => (said += d));
    child.stderr.on('data', (d) => (said += d));
    child.on('close', (code) => {
      fs.rmSync(out, { recursive: true, force: true });
      const why = /AssertionError[^:]*: ([^\n]*)/.exec(said)?.[1] ?? (code === 0 ? 'passed' : said.slice(-300));
      const right = p.file ? code !== 0 && /AssertionError/.test(said) : code === 0;
      console.log(`${right ? 'ok  ' : 'BAD '} ${p.name}: ${why}`);
      done(right);
    });
  });
}
(async () => {
  let bad = 0;
  const queue = wanted.map((p, k) => [p, k]);
  const lane = async () => {
    for (let one = queue.shift(); one !== undefined; one = queue.shift()) if (!(await run(one[0], one[1]))) bad += 1;
  };
  await Promise.all([lane(), lane(), lane()]);
  fs.rmSync(TO, { recursive: true, force: true });
  console.log(`mutate-darkmatter: ${wanted.length - bad} of ${wanted.length} as they should be`);
  process.exit(bad === 0 ? 0 : 1);
})();

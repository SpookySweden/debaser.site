// CYCLICAL OMEGA's unseen dark matter, shown red (2026-12-11): each plant breaks one promise in a copy of the check's own
// compile (Temp/omega-darkmatter-out: run Temp/check-omega-darkmatter.cjs's compile line first), and the check must fail on
// it; with nothing broken it must pass.
//   node Temp/cyclical/mutate-darkmatter.cjs ["<name>|<name>"]      (only the plants whose name holds one of these)
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
setTimeout(() => process.exit(3), 15 * 60_000).unref();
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
  { name: 'the lens shuts with the ring', file: DM, from: 'not move as it goes.)\n    const e = (0, exports.vaultRing)(view.z);', to: 'not move as it goes.)\n    const e = (0, exports.vaultRing)(view.z) * Math.min(1, ringed * 4);' },
  { name: 'the widest view not gathered', file: DM, from: '(-0.25 + 1.75 * pull -', to: '(0.4 -' },
  { name: 'the far light goes on into a galaxy', file: DM, from: 'const THINS = { from: 12, to: 36 }', to: 'const THINS = { from: 12, to: 460 }' },
  { name: 'the vaults go on into a galaxy', file: DM, from: 'const SHUTS = { from: 14, to: 30 }', to: 'const SHUTS = { from: 14, to: 460 }' },
  { name: 'the widest far light beside a galaxy', file: DM, from: /\(pixels\[i - 1\] !== 0 && mark\[i - 1\] === 0\)/g, to: 'false' },
  { name: 'the far light stays at POINT B', file: DM, from: 'Math.sqrt(field.outside)', to: '1' },
  { name: 'the sparks run while it is paused', file: SIM, from: 'momentOf(state) / Math.max(1, speed)', to: 'CYCLICAL_CLOCK_REAL++ * 400', also: ['"use strict";', '"use strict"; let CYCLICAL_CLOCK_REAL = 0;'] },
  { name: 'a vault is not black', file: DM, from: 'blackDisc(pixels, w, h, x, y, e * DISC);', to: '' },
  { name: 'a vault has no ring', file: DM, from: 'Math.floor(tone * ring * TONES))]);', to: 'Math.floor(tone * 0.1 * TONES))]);' },
  { name: 'a vault stays where a hole wakes', file: DM, from: 'v.wakes >= 0 && rails.holeMass[v.wakes] > 0', to: 'false' },
  { name: 'no galaxy in the vault', file: DM, from: /if \(view\.z < GLIMPSE\.from\)/, to: 'if (true)' },
  { name: 'the galaxy in the vault shows from everywhere', file: DM, from: /const slipped = [^;]*;/, to: 'const slipped = 0;', also: [/const fade = [^;]*;/, 'const fade = 1;'] },
  { name: 'no black at the end', file: DM, from: /if \(f >= exports\.ENDING\.out\) \{\s*pixels\.fill\(BLACK\);/, to: 'if (f >= exports.ENDING.out) {' },
  { name: 'the end does not draw in', file: DM, from: 'const fall = FALL[step];', to: 'const fall = 1;' },
  { name: 'the beat is missed', file: DM, from: 'beat: 0.0008', to: 'beat: 0.00001' },
  { name: 'no black at the heart of a burst', file: DM, from: /blackDisc\(pixels, w, h, x, y, wide - 0\.9[^;]*;/, to: '' },
  { name: 'the opening never seals', file: DM, from: 'sealed: 0.042', to: 'sealed: 0.12' },
  { name: 'the opening comes in one colour', file: DM, from: 'inks.push(best);', to: 'inks.push(0);' },
  { name: 'the opening in reduced motion', file: DM, from: /if \(!still\) \{\s*if \(rails\.f < exports\.OPENING\.sealed\)/, to: 'if (true) { if (rails.f < exports.OPENING.sealed)' },
  { name: 'the ending in reduced motion', file: DM, from: /if \(still\)\s*return;/, to: '' },
  { name: 'the opening at x1K', file: SIM, from: 'speed > 100', to: 'speed > 1e9' },
  { name: 'the opening is not made ahead', file: DM, from: /if \(next !== null\)\s*pourOf\(next, exports\.OPENING\.spare\);/, to: '' },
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

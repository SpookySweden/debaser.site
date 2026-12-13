// GL6 WORDS' plants, shown red: each breaks one promise in a copy of width-words.ts (the real file is never touched) and
// Temp/check-cyclical-width-words.cjs, pointed at the copy (WIDTHWORDS_SRC), must fail. Unplanted it must be green (run first).
//   node Temp/cyclical/mutate-width-words.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 10 * 60_000).unref();

const DIR = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'cyclical');
const CHECK = path.join(__dirname, '..', 'check-cyclical-width-words.cjs');
const SRC = fs.readFileSync(path.join(DIR, 'width-words.ts'), 'utf8').replace(/\r\n/g, '\n');

const PLANTS = [
  { name: 'widest at 0.5 (the AT ITS WIDEST window moved)', from: ['const WIDEST_FROM = 0.58;', 'const WIDEST_TO = 0.62;'], to: ['const WIDEST_FROM = 0.48;', 'const WIDEST_TO = 0.52;'] },
  { name: 'LY from the comoving value (width ignored: 31e9 flat)', from: ['return UNIVERSE_LY * widthAt(clamp01(f));'], to: ['return UNIVERSE_LY * 1;'] },
  { name: 'LY from the scale (scaleAt-like 1/16 shrink at the ends only)', from: ['return UNIVERSE_LY * widthAt(clamp01(f));'], to: ['return UNIVERSE_LY * Math.min(widthAt(clamp01(f)), 2);'] },
  { name: 'words switch at a wrong f (SPREADING OUT from 0.1)', from: ["if (g < SPREAD_TO) return 'THE SPREAD';"], to: ["if (g < 0.1) return 'THE SPREAD';"] },
  { name: 'POINT B begins at 0.9, not 0.85', from: ['if (g < STILL_FROM) return', 'if (g < RESCALE_FROM) return'], to: ['if (g < 0.9) return', 'if (g < RESCALE_FROM) return'] },
  { name: 'NaN at f 0 (a division by f)', from: ['return UNIVERSE_LY * widthAt(clamp01(f));'], to: ['return clamp01(f) === 0 ? NaN : UNIVERSE_LY * widthAt(clamp01(f));'] },
  { name: 'NaN at f 1 (a division by 1 - f)', from: ['return UNIVERSE_LY * widthAt(clamp01(f));'], to: ['return UNIVERSE_LY * widthAt(clamp01(f)) * (clamp01(f) === 1 ? NaN : 1);'] },
  { name: 'a NaN input is passed through', from: ['(Number.isFinite(f) ? Math.min(1, Math.max(0, f)) : 0)'], to: ['Math.min(1, Math.max(0, f))'] },
  { name: 'the AT ITS WIDEST window is open at the far end (0.62 excluded)', from: ['if (g <= WIDEST_TO) return'], to: ['if (g < WIDEST_TO) return'] },
  { name: 'the AT ITS WIDEST window too wide (+-0.03)', from: ['const WIDEST_FROM = 0.58;', 'const WIDEST_TO = 0.62;'], to: ['const WIDEST_FROM = 0.57;', 'const WIDEST_TO = 0.63;'] },
  { name: 'THE SHRINK never reached (POINT B to the end)', from: ['if (g < RESCALE_FROM) return'], to: ['if (g <= 1) return'] },
  { name: 'the number is in millions, not billions', from: ['const b = ly / 1e9;'], to: ['const b = ly / 1e6;'] },
  { name: 'the line drops the word', from: [' · ${widthWord(f)}`'], to: ['`'] },
  { name: 'POINT B size 93 billion (the box number, not the 31)', from: ['export const UNIVERSE_LY = 31e9;'], to: ['export const UNIVERSE_LY = 93e9;'] },
  { name: 'reads a clock', from: ['const clamp01 = '], to: ['const clamp01 = (void Date.now(), '] , tail: true },
];

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'width-plant-'));
const run = (env) => spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, ...env } });

const base = run({});
if (base.status !== 0) {
  console.log('UNPLANTED CHECK IS NOT GREEN:\n' + base.stdout + base.stderr);
  process.exit(1);
}
console.log('unplanted: green. ' + base.stdout.trim());

let bad = 0;
PLANTS.forEach((p, k) => {
  let text = SRC;
  let ok = true;
  p.from.forEach((from, i) => {
    if (!text.includes(from)) { ok = false; return; }
    text = text.split(from).join(p.to[i]);
  });
  if (!ok) { console.log(`PLANT ${k + 1} NOT APPLIED (text not found): ${p.name}`); bad += 1; return; }
  if (p.tail) text = text.replace('const clamp01 = (void Date.now(), ', 'const clamp01 = ').replace('const clamp01 = ', 'const _t = Date.now();\nconst clamp01 = ');
  const file = path.join(dir, 'width-words.ts');
  fs.writeFileSync(file, text);
  const r = run({ WIDTHWORDS_SRC: file });
  if (r.status === 0) { console.log(`PLANT ${k + 1} STAYED GREEN: ${p.name}`); bad += 1; }
  else console.log(`plant ${k + 1} red: ${p.name}  (${(r.stderr.split('\n').find((l) => /AssertionError|Error/.test(l)) || '').trim().slice(0, 110)})`);
});
fs.rmSync(dir, { recursive: true, force: true });
console.log(bad === 0 ? `all ${PLANTS.length} plants red` : `${bad} problem(s)`);
process.exit(bad === 0 ? 0 : 1);

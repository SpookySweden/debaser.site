/**
 * Plants for Temp/check-omega-deepfield.cjs: each breaks one thing in a copy of deepfield.ts (or of sim.ts, for the picker), and
 * the check must fail on it. Run: node Temp/DEEPFIELD/mutate.cjs
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..', '..');
const CY = path.join(ROOT, 'app', 'lib', 'backdrops', 'cyclical');
const read = (name) => fs.readFileSync(path.join(CY, name), 'utf8').replace(/\r\n/g, '\n');

const PLANTS = [
  ['the sheets move with the web', 'deepfield.ts', 'paces: [0.85, 0.7]', 'paces: [1, 1]'],
  ['one sheet, not two depths', 'deepfield.ts', 'paces: [0.85, 0.7]', 'paces: [0.85, 0.85]'],
  ['thickness ignores the web', 'deepfield.ts', 'const thick = (least + more * (low + (rich[d + l] * (1 - gx) + rich[d + r] * gx - low) * fy[y])) * even;', 'const thick = 0.6;'],
  ['half as many', 'deepfield.ts', 'count: 1400', 'count: 650'],
  ['twice as many', 'deepfield.ts', 'count: 1400', 'count: 2800'],
  ['every lot whole, so more and more', 'deepfield.ts', 'const come = (lot === top ? (4 ** t - 1) / 3 : 1) * there * 1.04;', 'const come = there * 1.04;'],
  ['dealt anew each visit', 'deepfield.ts', 'const seed = dealt(fold(tx * TILE + (n % TILE), columns), fold(ty * TILE + Math.floor(n / TILE), rows), lot * 2 + sheet);', 'const seed = (Math.random() * 4294967296) >>> 0;'],
  ['a square kept under another\'s name', 'deepfield.ts', 'const key = ((ty + 32768) * 65536 + tx + 32768) * 64 + lot * 2 + sheet;', 'const key = (ty + 32768) * 64 + lot * 2 + sheet;'],
  ['worked out every picture', 'deepfield.ts', 'if (tile !== undefined) return tile;', ''],
  ['there from the start', 'deepfield.ts', 'const there = clamp01((z - DEEP.from) / (DEEP.full - DEEP.from));', 'const there = 1;'],
  ['companions from zoom 8', 'deepfield.ts', 'from: 24, full: 30', 'from: 8, full: 9'],
  ['fourteen companions', 'deepfield.ts', 'most: 7,', 'most: 14,'],
  ['companions far off', 'deepfield.ts', 'near: 3, far: 8', 'near: 3, far: 20'],
  ['companions in full colour', 'deepfield.ts', 'tones: [0.3, 0.5]', 'tones: [1, 1]'],
  ['the galaxy you are in keeps its companions', 'deepfield.ts', 'if (dot === skip || zoom <= COMPANIONS.from', 'if (zoom <= COMPANIONS.from'],
  ['the near ones listed once and never again', 'deepfield.ts', 'near.cycle !== cycle || near.w !== view.w || near.age >= LIST.every || moved > COMPANIONS.margin / 4 || Math.abs(view.height / near.height - 1) > 0.08', 'near.cycle !== cycle'],
  ['the list takes in only what is on screen now', 'deepfield.ts', 'wider: 1.5, sooner: 0.7', 'wider: 0.02, sooner: 1'],
  ['the web read all at once', 'deepfield.ts', "} while (reading.busy && web.key === '');", '} while (reading.busy);'],
  ['the first reading a slice too', 'deepfield.ts', "} while (reading.busy && web.key === '');", '} while (false);'],
  ['the counts of the last reading left in', 'deepfield.ts', 'reading.count.fill(0);', ''],
  ['the ranks of the last reading left in', 'deepfield.ts', 'reading.ranks.fill(0);', ''],
  ['the picker taking a companion','sim.ts', 'return dotUnder(state, x, y, env, deep ? 2 : Math.max(2, smudgeRadius(view.z, 1)), deep);', 'return dotUnder(state, x, y, env, 140, false);'],
];

let missed = 0;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'deepfield-'));
PLANTS.forEach(([name, file, from, to], n) => {
  const source = read(file);
  if (source.split(from).length !== 2) throw new Error(`the plant "${name}" does not fit ${file}`);
  const copy = path.join(dir, `${n}-${file}`);
  fs.writeFileSync(copy, source.replace(from, () => to));
  let caught = false;
  let why = '';
  try {
    execFileSync(process.execPath, [path.join(ROOT, 'Temp', 'check-omega-deepfield.cjs')], {
      env: { ...process.env, [file === 'sim.ts' ? 'SIM_SRC' : 'DEEPFIELD_SRC']: copy },
      stdio: 'pipe',
    });
  } catch (error) {
    // Caught only by a proof failing: a check that did not run at all has caught nothing.
    why = (String(error.stderr).split('\n').find((line) => line.startsWith('FAIL:')) ?? '').slice(0, 120);
    if (!why) throw new Error(`the plant "${name}" stopped the check: ${String(error.stderr).slice(0, 600)}`);
    caught = true;
  }
  if (!caught) missed += 1;
  console.log(`${caught ? 'caught' : 'MISSED'}: ${name}${why ? ` — ${why}` : ''}`);
});
fs.rmSync(dir, { recursive: true, force: true });
console.log(`${PLANTS.length - missed}/${PLANTS.length} plants caught`);
process.exit(missed > 0 ? 1 : 0);

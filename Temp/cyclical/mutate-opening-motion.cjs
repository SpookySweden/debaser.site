// THE BOUNCE's motion, shown red (2026-12-13): each plant breaks one promise in a copy of the check's own compile
// (Temp/omega-opening-motion-out, made by the unplanted run first) and Temp/check-omega-opening-motion.cjs, pointed at the copy
// (OPENINGMOTION_OUT), must fail on it; unplanted it must pass. Equivalent mutants are dropped, said in the report.
//   node Temp/cyclical/mutate-opening-motion.cjs ["<name>|<name>"]
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 40 * 60_000).unref();
const CHECK = path.join(__dirname, '..', 'check-omega-opening-motion.cjs');
const FROM = path.join(__dirname, '..', 'omega-opening-motion-out');
const TO = path.join(__dirname, 'opening-motion-plant-out');
const DM = 'cyclical/darkmatter.js';
const HEAD = 'const m = clamp01(flight * 1.2 - 0.2 * lead);';
const CUBIC = 'return 1 - r * r * r;\n}\n/** The pale flash';

const PLANTS = [
  { name: 'nothing broken' },
  // 1. outBack back in: the head overshoots 1 and settles back
  { name: 'outBack back in (overshoot and settle)', file: DM, from: CUBIC, to: 'const u = m - 1; return 1 + 2.4 * u * u * u + 1.4 * u * u;\n}\n/** The pale flash' },
  // 2. no lead and follow
  { name: 'no lead/follow (all leave together)', file: DM, from: HEAD, to: 'const m = clamp01(flight);' },
  // 3. the area overshoots and settles back
  { name: 'the area swells past its size and settles back', file: DM, from: /return 6 \+ 7 \* \(1 - r \* r \* r\);/, to: 'const u = clamp01(infant) - 1; return 6 + 7 * (1 + 2.4 * u * u * u + 1.4 * u * u);' },
  // 4. the flash ends with the flight
  { name: 'the flash ends with the flight', file: DM, from: /: 0\.12 \* \(1 - \(0, cycle_1\.ease\)\(infant\)\) \*\* 3;/, to: ': 0;' },
  // 5. a final place off by a cell
  { name: 'a knot ends a cell short of its place', file: DM, from: CUBIC, to: 'return 0.985 * (1 - r * r * r);\n}\n/** The pale flash' },
  // 6. a backward step of one frame
  { name: 'one frame of backward step', file: DM, from: HEAD, to: 'const m = clamp01(flight * 1.2 - 0.2 * lead - (flight > 0.4999 && flight < 0.5001 ? 0.03 : 0));' },
  // 7. the flash steps at the flight's end
  { name: 'the flash steps at the flight end', file: DM, from: /0\.12 \+ 0\.13 \* \(1 - \(0, cycle_1\.ease\)\(flight\)\)/, to: '0.25 * (1 - (0, cycle_1.ease)(flight))' },
  // 8. speed rises (smoothstep: slow start)
  { name: 'a slow start (smoothstep): speed rises first', file: DM, from: CUBIC, to: 'return m * m * (3 - 2 * m);\n}\n/** The pale flash' },
  // 9. the area shrinks a little at the end
  { name: 'the area shrinks back at the end', file: DM, from: /return 6 \+ 7 \* \(1 - r \* r \* r\);/, to: 'return 6 + 7 * (1 - r * r * r) - (infant > 0.9 ? 1.5 * (infant - 0.9) : 0);' },
  // 10. the picture ignores the flash
  { name: 'the drawn floor has no flash', file: DM, from: 'white, openingFlash(flight, infant))', to: 'white, 0)' },
  // 11. the knots are drawn on today's slow start
  { name: 'the drawn knots on today\'s slow ease', file: DM, from: /const head = openingHead\(flight, Math\.min\(1, Math\.hypot\(dx, dy\) \/ mx\)\);/, to: 'const head = (0, cycle_1.ease)(flight);' },
  // 12. the head leaves the wrong way: the far ones lead
  { name: 'the far knots lead', file: DM, from: HEAD, to: 'const m = clamp01(flight * 1.2 - 0.2 * (1 - lead));' },
  // 13. the lead is a half of the flight (no longer about a fifth)
  { name: 'the follow is half the flight', file: DM, from: HEAD, to: 'const m = clamp01(flight * 1.5 - 0.5 * lead);' },
  // 14. a knot a little past its place at the end (overshoot without settling)
  { name: 'a knot ends past its place', file: DM, from: CUBIC, to: 'return Math.min(1.02, 1.02 * (1 - r * r * r));\n}\n/** The pale flash' },
];

const only = process.argv[2] ? process.argv[2].split('|') : null;
const wanted = PLANTS.filter((p) => only === null || only.some((o) => p.name.includes(o)));
const put = (text, from, to, name) => {
  const next = text.replace(from, () => to);
  if (next === text) throw new Error(`mutate-opening-motion: nothing to break for "${name}"`);
  return next;
};
let wrong = 0;
for (const [k, p] of wanted.entries()) {
  const out = path.join(TO, String(k));
  fs.rmSync(out, { recursive: true, force: true });
  fs.cpSync(FROM, out, { recursive: true });
  if (p.file) {
    const file = path.join(out, p.file);
    fs.writeFileSync(file, put(fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n'), p.from, p.to, p.name));
  }
  const r = spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, OPENINGMOTION_OUT: out } });
  const red = r.status !== 0;
  const expected = p.file ? red : !red;
  if (!expected) wrong += 1;
  const why = ((r.stderr || '').split('\n').find((l) => /AssertionError|Error/.test(l)) || '').trim().slice(0, 150);
  console.log(`${expected ? 'ok ' : 'BAD'}  ${p.file ? (red ? 'RED  ' : 'GREEN') : (red ? 'RED  ' : 'GREEN')}  ${p.name}${why ? '  <- ' + why : ''}`);
  fs.rmSync(out, { recursive: true, force: true });
}
console.log(wrong === 0 ? `all ${wanted.length} as expected` : `${wrong} not as expected`);
process.exit(wrong === 0 ? 0 : 1);

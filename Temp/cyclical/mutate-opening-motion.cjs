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
const CUBIC = 'return 1 - r * r * r;';
const SWELL = 'return 6 + 7 * (0, cycle_1.ease)(infant);';
const FLASH = /return 0\.25 \* \(1 - \(0, cycle_1\.ease\)\(clamp01\(flight \/ exports\.OPENING_FLASH_END\)\)\);/;
const SMOOTH3 = /return g \* g \* \(3 - 2 \* g\);/;

const PLANTS = [
  { name: 'nothing broken' },
  // The bounce's own plants (the old ones still red), adapted to the new helper text
  { name: 'outBack back in (overshoot and settle)', file: DM, from: CUBIC, to: 'const u = m - 1; return 1 + 2.4 * u * u * u + 1.4 * u * u;' },
  { name: 'no lead/follow (all leave together)', file: DM, from: HEAD, to: 'const m = clamp01(flight);' },
  { name: 'the area swells past its size and settles back', file: DM, from: SWELL, to: 'const u = clamp01(infant) - 1; return 6 + 7 * (1 + 2.4 * u * u * u + 1.4 * u * u);' },
  { name: 'a knot ends a cell short of its place', file: DM, from: CUBIC, to: 'return 0.985 * (1 - r * r * r);' },
  { name: 'one frame of backward step', file: DM, from: HEAD, to: 'const m = clamp01(flight * 1.2 - 0.2 * lead - (flight > 0.4999 && flight < 0.5001 ? 0.03 : 0));' },
  { name: 'the flash steps at the flight end', file: DM, from: FLASH, to: 'return flight < 1 ? 0.12 + 0.13 * (1 - (0, cycle_1.ease)(flight)) : 0;' },
  { name: 'a slow start (smoothstep): speed rises first', file: DM, from: CUBIC, to: 'return m * m * (3 - 2 * m);' },
  { name: 'the area shrinks back at the end', file: DM, from: SWELL, to: 'return 6 + 7 * (0, cycle_1.ease)(infant) - (infant > 0.9 ? 1.5 * (infant - 0.9) : 0);' },
  { name: 'the drawn floor has no flash', file: DM, from: 'white, openingFlash(flight))', to: 'white, 0)' },
  { name: "the drawn knots on today's slow ease", file: DM, from: /heads\[k\] = openingHead\(flight, Math\.min\(1, Math\.hypot\(dx, dy\) \/ mx\)\);/, to: 'heads[k] = (0, cycle_1.ease)(flight);' },
  { name: 'the far knots lead', file: DM, from: HEAD, to: 'const m = clamp01(flight * 1.2 - 0.2 * (1 - lead));' },
  { name: 'the follow is half the flight', file: DM, from: HEAD, to: 'const m = clamp01(flight * 1.5 - 0.5 * lead);' },
  { name: 'a knot ends past its place', file: DM, from: CUBIC, to: 'return Math.min(1.02, 1.02 * (1 - r * r * r));' },
  // THE POLISH's plants (2026-12-13)
  { name: 'POLISH the swell on the bounce\'s quicker clock (stages arrive early)', file: DM, from: SWELL, to: 'const r = 1 - clamp01(infant); return 6 + 7 * (1 - r * r * r);' },
  { name: 'POLISH the flash lingers at 0.12 (a floor)', file: DM, from: FLASH, to: 'return Math.max(0.12, 0.25 * (1 - (0, cycle_1.ease)(clamp01(flight / exports.OPENING_FLASH_END))));' },
  { name: 'POLISH the flash ends past the flight (named time 1.4)', file: DM, from: 'exports.OPENING_FLASH_END = 1;', to: 'exports.OPENING_FLASH_END = 1.4;' },
  { name: 'POLISH the flash dies early (0.7 of the flight): the backdrop darkens ahead of today', file: DM, from: 'flight / exports.OPENING_FLASH_END', to: 'flight / 0.7' },
  { name: 'POLISH the floor cools on a quicker clock after the flight', file: DM, from: /dusk, ground, \(0, cycle_1\.ease\)\(infant\)/, to: 'dusk, ground, (0, cycle_1.ease)(Math.min(1, infant * 1.1))' },
  { name: 'POLISH the faint matter pops in at the flight end', file: DM, from: /const g = clamp01\(\(flight - 0\.6\) \/ 0\.4\);\n\s*return g \* g \* \(3 - 2 \* g\);/, to: 'return flight >= 1 ? 1 : 0;' },
  { name: 'POLISH the faint matter wiped through the flight as before', file: DM, from: 'const mf = openingMatter(flight);', to: 'const mf = 0;' },
  { name: 'POLISH the glow pops on at arrival', file: DM, from: /const g = clamp01\(\(head - 0\.8\) \/ 0\.2\);\n\s*return g \* g \* \(3 - 2 \* g\);/, to: 'return head >= 1 ? 1 : 0;' },
  // NOT COVERED (CYCLICAL 2026-12-18, the polish's prereview fixes in 2aea7032): undoing either leaves this check green, so both
  // are kept on reading alone: a border speck gated by its owner's glow instead of the ink's place, and hand.since counted during
  // the flight after a scrub back. A claim for them needs the pour's border cells and a scrub sequence; not built.
  { name: 'POLISH every place lights at the first glow (no per-place gate)', file: DM, from: 'if (glows !== null && ((luck >>> 4) & 4095) / 4096 >= glows[whose])', to: 'if (false)' },
  { name: 'POLISH no edge fade (always shown)', file: DM, from: /const g = clamp01\(dist \/ exports\.OPENING_EDGE\);/, to: 'const g = 1;' },
  { name: 'POLISH off-picture knots never fade (sliced at the edge)', file: DM, from: 'return openingEdge(Math.min(hx, hy, w - 1 - hx, h - 1 - hy));', to: 'return 1;' },
  { name: 'POLISH a place on the picture fades too', file: DM, from: /if \(px >= 0 && py >= 0 && px < w && py < h\)\n\s*return 1;/, to: 'if (false) return 1;' },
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
  const out = path.join(TO, process.pid + '-' + k);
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

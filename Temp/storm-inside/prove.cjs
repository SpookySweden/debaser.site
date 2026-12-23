/*
 * INSIDE A STORM's check seen red: each fault below put into a copy of the compiled code, and the part of the check that owns it must fail.
 * `node Temp/storm-inside/prove.cjs [part of a name]`, after `node -e "require('./Temp/storm-inside/bench.cjs').compile('tree')"`. Four side by side.
 */
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '../..');
const FROM = path.join(ROOT, 'Temp/storm-inside/out/tree');
const G = 'backdrops/starfieldplus/';
const PLANTS = [
  ['shipped switched off', 'steady:2', 'inside', 'exports.INSIDE = { on: true', 'exports.INSIDE = { on: false'],
  ['the light not dimmed, the cloud not there', 'law:1', 'inside', 'const LEAST = 0.02;', 'const LEAST = 9;'],
  ['no colour of its own: grey through water', 'law:0', 'inside', 'return [0.33, 0.39, 0.375];', 'return [0.33, 0.39, 0.8];'],
  ['as thick near as far', 'law:0', 'inside', 'let left = Math.exp(-deep * thickness);', 'let left = 0.3;'],
  ['the same at every strength', 'law:0', 'inside', 'const worst = s.light * clamp01((now.top - w0) / (w1 - w0));', 'const worst = s.light;'],
  ['black at its worst', 'law:0', 'inside', 'const darkest = 0.36;', 'const darkest = 0; HIDE = 1;'],
  ['the ride switches it', 'law:1', 'inside', 'for (const s of storms.list) {\n        const to', 'if (storms.ride === null) return;\n    for (const s of storms.list) {\n        const to'],
  ['no eye', 'eye', 'inside', 'eye: s.light * smooth(e0, e1, now.top)', 'eye: 0'],
  ['rain in the eye', 'eye', 'inside', 'smooth(0.12, 0.9, round)', 'smooth(0.12, 0.9, 1)'],
  ['a flash every slot whatever TIME', 'flash:1', 'inside', 'Math.abs(view.real - inside.struck) < exports.GAP', 'false'],
  ['a flash too bright', 'flash:0', 'inside', 'let glow = lRow;', 'let glow = lit;', /INK\[TONES \+ n\] = .*;/, 'INK[TONES + n] = 0xffffffff;'],
  ['thunder without its flash', 'flash:0', 'draw-bodies', 'heard.slot = state.storms.inside.count;', 'heard.slot = Math.floor(state.clock);'],
  ['flashes with motion reduced', 'glow', 'inside', 'if (view.still) {', 'if (false) {'],
  ['its height nothing to it', 'orbit', 'inside', 'const under = low ? 1 - smooth(0.72, 1.12, high / tall) : 0;', 'const under = 1;'],
  ['flashes on the day side', 'orbit', 'inside', 'const dark = 1 - smooth(-0.12, 0.02, sun);', 'const dark = 1;'],
  ['no flash from orbit', 'orbit', 'inside', 'if (light > 0.02 && under < 1)', 'if (false)'],
  ['storms that hop with the weather', 'steady:2', 'inside', 'Math.abs(gone) < 1 ? 1 - Math.exp(-GLIDES * Math.abs(gone)) : 1', '1'],
  ['cells off an earlier picture', 'law:1', 'inside', 'if (y < foot + STEP * spare)', 'if (y < skyline[i] - STEP)', /upToSkyline\(cols, rows\);/, ''],
  ['the rings under the cloud', 'glow', 'draw-bodies', /if \(!inside_1\.INSIDE\.on \|\| !overAir\)\s*rings\(\);/, 'rings();const rings2 = rings;', /inside\(\);\s*rings\(\);/, 'inside();'],
  ['a flash by the slow clock', 'paused', 'inside', 'Math.max(0, view.real - inside.real)', 'Math.abs(gone)'],
  // STORM FAST's savings taken out, one by one.
  ['every place of the grid worked out whole', 'work:1', 'inside', 'fine: 0.5, tone', 'fine: -1, tone'],
  ['what is broad worked out between places too', 'work:0', 'inside', 'const EASY = { deep: 0.35', 'const EASY = { deep: -1'],
  ['the cloud read to its finest where it has none', 'work:1', 'inside', 'if (cloud + 0.31 <= gap)', 'if (false)', /lows\[k\]\[g\] = \(lows\[k\]\[a\] \+ lows\[k\]\[b\]\) \/ 2;/, 'lows[k][g] = NaN;'],
  ['the sky far behind always drawn', 'work:0', 'inside', 'return !far.drawn;', 'far.drawn = true; return false;'],
  ['the sky far behind left out where it is seen', 'work:1', 'inside', 'far.shut = 0;', '0;', /if \(!\(Math\.abs\(state\.clock - far\.at\) < 0\.1\)\)/, 'if (false)'],
  ['the flash lost on a giant between places', 'work:1', 'inside', 'if (k === 1 && Number.isNaN(fars[g]))', 'if (false)'],
  ['a net made whole for every picture', 'work:1', 'inside', 'const parts = !same ? 1', 'const parts = true ? 1'],
  ['the shadows all looked for at once', 'work:0', 'inside', 'strikes && from < 3 ? 3 : from', 'from < 3 ? 3 : from'],
  ['a row in eight where the giant is seen', 'work:1', 'inside', 'left: 0.12 }', 'left: 9 }'],
  ['what is kept shown for another sky', 'law:1', 'inside', 'const same = KEPT.of === inside', 'const same = KEPT.of !== null'],
  ['a clear sky looked over whole', 'work:0', 'inside', 'inside.none = some ? 0 : 1;', 'inside.none = 0;'],
  ['the cloud by a clock that never stops', 'paused', 'draw-bodies', /clock: \(0, state_1\.airClock\)\(state\), real/, 'clock: state.clock, real'],
];
const only = process.argv[2] ?? '';
let bad = 0;
const one = async ([what, part, file, text, to, text2, to2], n) => {
  const out = path.join(ROOT, 'Temp/storm-inside/out', `plant-${n}`);
  fs.rmSync(out, { recursive: true, force: true });
  fs.cpSync(FROM, out, { recursive: true });
  const at = path.join(out, G, `${file}.js`);
  const was = fs.readFileSync(at, 'utf8');
  const now = was.replace(text, () => (what === 'black at its worst' ? 'const darkest = 0; filter.fill(0);' : to)).replace(text2 ?? /$^/, () => to2);
  fs.writeFileSync(at, now);
  let said = '';
  await new Promise((done) => {
    const child = spawn(process.execPath, [path.join(ROOT, 'Temp/check-omega-inside-storm.cjs'), out, part], { cwd: ROOT });
    for (const from of [child.stdout, child.stderr]) from.on('data', (d) => (said += d));
    child.on('close', done);
  });
  const line = said.split('\n').find((l) => l.startsWith('PART '));
  const faults = line === undefined ? null : JSON.parse(line.slice(5)).faults;
  const right = now !== was && faults !== null && faults.length > 0;
  if (!right) bad += 1;
  console.log(`${right ? 'ok ' : 'BAD'} ${what}: ${now === was ? 'the line is gone' : faults === null ? `fell over: ${said.slice(0, 200)}` : faults.length === 0 ? 'all green' : `RED: ${faults[0].slice(0, 170)}`}`);
  fs.rmSync(out, { recursive: true, force: true });
};
const left = PLANTS.filter(([what]) => what.includes(only)).map((p, n) => [p, n]);
Promise.all(Array.from({ length: 4 }, async () => { for (let next = left.shift(); next !== undefined; next = left.shift()) await one(...next); })).then(() => process.exit(bad === 0 ? 0 : 1));

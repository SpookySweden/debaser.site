// CYCLICAL OMEGA's INSPECT and EDIT check, shown red: each plant breaks one promise in a copy of edit-model.ts or InspectCard.tsx
// (the real files are never touched: the planted source is transpiled into a temporary copy of the compile in Temp/omega-edit-out,
// kept under Temp/ so react resolves from the repo's node_modules)
// and Temp/check-cyclical-edit.cjs, pointed at the copy with CYCLICAL_EDIT_OUT, must fail on it. Unplanted it must be green
// (run first, once on the real compile and once on the transpiled copy, so the two ways of compiling are known to agree).
// Compile first (the check's header line), then: node Temp/cyclical/mutate-edit.cjs
// Under a minute is not promised: the check steps bodies a few thousand times and each plant runs it whole. Time limit 25 minutes.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const ts = require('typescript');
setTimeout(() => process.exit(3), 25 * 60_000).unref();

const ROOT = path.join(__dirname, '..', '..');
const BUILD = path.join(ROOT, 'Temp', 'omega-edit-out');
const CHECK = path.join(ROOT, 'Temp', 'check-cyclical-edit.cjs');
const FILES = {
  model: { src: path.join(ROOT, 'app', 'lib', 'backdrops', 'cyclical', 'edit-model.ts'), out: path.join('lib', 'backdrops', 'cyclical', 'edit-model.js') },
  card: { src: path.join(ROOT, 'app', 'components', 'backdrops', 'InspectCard.tsx'), out: path.join('components', 'backdrops', 'InspectCard.js') },
  slider: { src: path.join(ROOT, 'app', 'lib', 'backdrops', 'cyclical', 'edit-slider.ts'), out: path.join('lib', 'backdrops', 'cyclical', 'edit-slider.js') },
};
// The files are CRLF on Windows: plant against LF text.
const source = Object.fromEntries(Object.entries(FILES).map(([key, f]) => [key, fs.readFileSync(f.src, 'utf8').replace(/\r\n/g, '\n')]));

const RESET_BODIES = 'bodies: placeAll(state.rails.map((b) => ({ ...b })), state.time) };';

const PLANTS = [
  // The four the cloud lane's prove-omega-edit.cjs had.
  { file: 'model', name: "wrong units (a planet's size in Earths read as the raw sim number)", from: 'earthsPerRadius: 12.5,', to: 'earthsPerRadius: 1,' },
  { file: 'model', name: 'an edit not setting the body loose (it stays on its rail)', from: 'function loosen(b: EditBody): void {\n  b.loose = true;\n  b.orbit = null;\n}', to: 'function loosen(b: EditBody): void {\n  void b;\n}' },
  { file: 'model', name: 'RESET leaving drift (the edited bodies kept, only marked as on rails)', from: RESET_BODIES, to: 'bodies: placeAll(state.bodies.map((b) => ({ ...b, loose: false })), state.time) };' },
  { file: 'model', name: 'a row let out of its range (the clamp on an edit taken away)', from: 'const clamp = (value: number, row: Row): number => Math.min(row.max, Math.max(row.min, value));', to: 'const clamp = (value: number, row: Row): number => (row.max < 0 ? 0 : value);' },
  // New: RESET.
  { file: 'model', name: 'RESET leaving an added body', from: RESET_BODIES, to: "bodies: placeAll([...state.rails.map((b) => ({ ...b })), ...state.bodies.filter((b) => b.role === 'added').map((b) => ({ ...b }))], state.time) };" },
  { file: 'model', name: 'RESET not bringing a removed moon back', from: RESET_BODIES, to: 'bodies: placeAll(state.rails.filter((r) => state.bodies.some((b) => b.id === r.id)).map((b) => ({ ...b })), state.time) };' },
  { file: 'model', name: 'RESET keeping the count of added bodies', from: 'rails: state.rails, added: 0, bodies', to: 'rails: state.rails, added: state.added, bodies' },
  // New: what an edit does.
  { file: 'model', name: "a sun's mass edit not loosening its planets (B2: where they cannot be re-fitted, a twin's)", from: '      else loosenChildren(bodies, b.id);', to: '' },
  { file: 'model', name: 'a choice row accepting a word it has not got', from: "if (row.kind === 'choice' && !(row.options ?? []).some((o) => o.value === value)) return state;", to: '' },
  { file: 'model', name: 'a switch row accepting any word', from: "if (row.kind === 'switch' && typeof value !== 'boolean' && value !== 'on' && value !== 'off' && value !== 1 && value !== 0) return state;", to: '' },
  { file: 'model', name: 'a slider row accepting NaN or a word (the body goes to NaN)', from: "if ((row.kind === 'range' || row.kind === 'count') && (typeof value !== 'number' || Number.isNaN(value))) return state;", to: '' },
  { file: 'model', name: 'density not following the size (a planet: radius squared, not cubed)', from: '(5.51 * massShown) / radiusShown ** 3', to: '(5.51 * massShown) / radiusShown ** 2' },
  { file: 'model', name: 'a sun made a dwarf keeping all its mass', from: 'const DWARF_MASS = 0.6;', to: 'const DWARF_MASS = 1;' },
  // New: moons and added bodies.
  { file: 'model', name: 'MOONS taking away the innermost moon, not the outermost', from: 'if (length(sub(m, planet)) > length(sub(outer, planet))) outer = m;', to: 'if (length(sub(m, planet)) < length(sub(outer, planet))) outer = m;' },
  { file: 'model', name: 'edited() blind to an added or removed body', from: 'state.bodies.length !== state.rails.length || state.bodies.some((b) => b.loose)', to: 'state.bodies.some((b) => b.loose)' },
  { file: 'model', name: 'an added body always getting the id a1', from: 'const added = state.added + 1;\n  const m = init.m', to: 'const added = 1;\n  const m = init.m' },
  // New: the stepper.
  { file: 'model', name: 'a black hole not swallowing by its reach (it is stepped as a planet)', from: 'const kindOf = (b: EditBody): number => (isHole(b) ? HOLE : isSun(b) ? SUN : PLANET);', to: 'const kindOf = (b: EditBody): number => (isSun(b) ? SUN : PLANET);' },
  { file: 'model', name: 'stepState not additive (each call floors its own seconds into steps)', from: 'const steps = Math.max(0, Math.floor((time + 1e-9) / h) - Math.floor((state.time + 1e-9) / h));', to: 'const steps = Math.max(0, Math.floor(seconds / h));' },
  { file: 'model', name: 'an input state mutated (the bodies copied shallow)', from: 'const copyBodies = (state: EditState): EditBody[] => state.bodies.map((b) => ({ ...b }));', to: 'const copyBodies = (state: EditState): EditBody[] => state.bodies.map((b) => b);' },
  { file: 'model', name: 'a frame that costs 2.5 ms (a busy wait in the 1/60 s call from time 0)', from: 'const world = newWorld({', to: 'if (seconds === 1 / 60 && state.time < 15) {\n    const until = performance.now() + 2.5;\n    while (performance.now() < until) {\n      // wasted\n    }\n  }\n  const world = newWorld({' },
  // New: the card.
  { file: 'card', name: 'the card drawing an svg', from: '<div data-inspect-line="">{card.line}</div>', to: '<div data-inspect-line="">{card.line}<svg width="4" height="4" /></div>' },
  { file: 'card', name: '[ RESET ] missing its data-explain', from: "{...explain('PUTS EVERY BODY BACK ON ITS RAILS', 'EVERY EDIT IN THIS SYSTEM IS UNDONE, ADDED BODIES GO')}", to: '' },
  { file: 'card', name: 'a slider missing its data-explain', from: '{...explain(`SETS ${row.label} BY SLIDING`, row.tip)}', to: '' },
  { file: 'card', name: "a key's data-explain empty", from: "`LOWERS ${row.label} BY ONE STEP`, row.tip)", to: "'', row.tip)" },
  // BODY EDITOR F2 and F3 (OMEGA-STRUCTURE's BODY-EDITOR.md, "THE SMALLEST FIX").
  { file: 'model', name: 'F2: a sun\'s MASS on the straight-line slider again (not a log row)', from: "'SUNS', massShown, isHole(b) ? 0.5 : 0.05, 1000, 0.05, true)", to: "'SUNS', massShown, isHole(b) ? 0.5 : 0.05, 1000, 0.05)" },
  { file: 'slider', name: 'F2: a key press on a log row moving it by its step, not a tenth', from: 'by > 0 ? row.value * NUDGE : row.value / NUDGE', to: 'row.value + by * row.step' },
  { file: 'slider', name: 'F2: the log slider read back on a straight line', from: 'row.min * (row.max / row.min) ** share', to: 'row.min + (row.max - row.min) * share' },
  // BODY EDITOR B1 (BODY-EDITOR.md, "Proofs and plants": "`loosen` for look rows").
  { file: 'model', name: 'B1: a look edit sets the body loose (loosen for look rows)', from: '  if (!isLookEdit(b, key, value) && !rails) loosen(b);', to: '  if (!rails) loosen(b);' },
  { file: 'model', name: 'B1: a world made a black hole kept on its rails (counted a look edit)', from: "(key === 'type' && !heavy(b) && value !== 'hole')", to: "(key === 'type' && !heavy(b))" },
  // BODY EDITOR B2 (BODY-EDITOR.md, "Proofs and plants": "re-fit from the old mass").
  { file: 'model', name: 'B2: re-fit from the old mass', from: '  for (const c of bodies) if (c.parent === parent.id && !c.loose) refitOrLoosen(c, parent, parent.m, time);', to: '  for (const c of bodies) if (c.parent === parent.id && !c.loose) refitOrLoosen(c, parent, c.held, time);' },
  { file: 'model', name: "B2: a sun's MASS still sets its planets loose (no re-fit)", from: '      if (rails) refitChildren(bodies, b, state.time);', to: '      if (false) refitChildren(bodies, b, state.time);' },
  { file: 'model', name: 'B2: a leaving path kept on a rail', from: 'if (el === null || !(el.a < Infinity) || !(el.e < 1) || el.a * (1 - el.e) <= parent.r + b.r)', to: 'if (el === null || (el.a < Infinity && el.a * (1 - el.e) <= parent.r + b.r))' },
  { file: 'model', name: 'B2: a path into its sun kept on a rail', from: ' || el.a * (1 - el.e) <= parent.r + b.r) return null;', to: ') return null;' },
  { file: 'model', name: 'B2: the rail started from the wrong moment', from: 'm0: el.mean - n * time, n };', to: 'm0: el.mean, n };' },
  { file: 'model', name: "B2: a twin's sun re-fitted (its second sun has no rail)", from: "state.rails.filter((r) => r.role === 'sun').length === 1", to: 'true' },
  // 2026-12-12 (Luke, PHO-23 I's card: ICE read 9.93 g/cm3).
  { file: 'model', name: 'DENSITY: one mass scale for every world (ICE 9.93 back)', from: '  const made = state.rails.find((one) => one.id === b.id) ?? b.made ?? b;\n', to: '  return UNITS.earthsPerMass;\n  const made = state.rails.find((one) => one.id === b.id) ?? b.made ?? b;\n' },
  { file: 'model', name: 'DENSITY: ice as dense as rock', from: 'ice: 1.9,', to: 'ice: 5.51,' },
  { file: 'model', name: "DENSITY: a world's MASS edit set on the old scale", from: 'number / earthsPerMassOf(state, b);', to: 'number / UNITS.earthsPerMass;' },
  { file: 'model', name: "SPIN: its unit back to 'TURNS/MIN'", from: "'TURNS A MINUTE'", to: "'TURNS/MIN'" },
  { file: 'model', name: 'SPIN: no DAY row', from: "    if (b.spin !== 0) rows.push(worked('day',", to: "    if (false) rows.push(worked('day'," },
  { file: 'model', name: 'TYPE: a new material leaving the size alone (the density stuck)', from: '      if (b.type !== from && dFrom !== undefined && dTo !== undefined) {', to: '      if (false) {' },
  { file: 'model', name: 'TYPE: the cube root the wrong way round', from: 'const r = b.r * Math.cbrt(dFrom / dTo);', to: 'const r = b.r * Math.cbrt(dTo / dFrom);' },
  { file: 'model', name: 'TYPE: the mass moved instead of the size', from: 'const r = b.r * Math.cbrt(dFrom / dTo);', to: 'b.m *= dTo / dFrom;\n        const r = b.r;' },
  { file: 'model', name: 'B9: ROUND ORBIT at the speed of a body leaving (the root of 2)', from: 'Math.sqrt((G * parent.m) / away)', to: 'Math.sqrt((2 * G * parent.m) / away)' },
  { file: 'model', name: 'B9: ROUND ORBIT set going the other way round', from: 'unit(cross(unit(n), r))', to: 'unit(cross(r, unit(n)))' },
  { file: 'model', name: 'B9: ROUND ORBIT letting it loose (not a rail edit)', from: "'tilt', 'round']);", to: "'tilt']);" },
  { file: 'card', name: 'B9: the ROUND ORBIT key not drawn', from: '    if (option === undefined) return null;\n', to: '    return null;\n' },
  { file: 'model', name: 'F3: a mass edit leaving the size alone (density not held)', from: '        if (size !== undefined && was > 0) b.r = Math.min(Math.max(size.max / per, b.r), Math.max(Math.min(size.min / per, b.r), b.r * Math.cbrt(b.m / was)));\n', to: '' },
];

/** The copy of the compile with `file` replaced by `text` (transpiled the way the check's tsc line compiles it). */
const transpile = (file, text) =>
  ts.transpileModule(text, {
    fileName: FILES[file].src,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  }).outputText;

const runCheck = (out) => spawnSync(process.execPath, [CHECK], { encoding: 'utf8', timeout: 5 * 60_000, env: { ...process.env, CYCLICAL_EDIT_OUT: out } });
const firstLine = (run) => (/^\w*Error[^\n]*/m.exec(run.stderr)?.[0] ?? run.stderr.split('\n').find((l) => l.trim()) ?? run.stdout.split('\n').filter((l) => l.trim()).pop() ?? '').slice(0, 170);

if (!fs.existsSync(path.join(BUILD, FILES.model.out))) {
  console.log('Temp/omega-edit-out is not compiled: run the compile line in the header of Temp/check-cyclical-edit.cjs first');
  process.exit(2);
}
const dir = fs.mkdtempSync(path.join(ROOT, 'Temp', 'edit-plant-'));
let bad = 0;
try {
  const real = runCheck(BUILD);
  console.log(`${real.status === 0 ? 'green' : 'RED  '}  unplanted, the real compile: ${real.stdout.split('\n').filter((l) => l.trim()).pop() ?? ''}`);
  if (real.status !== 0) {
    bad += 1;
    console.log(`      ${firstLine(real)}`);
  }
  fs.cpSync(BUILD, dir, { recursive: true });
  for (const key of Object.keys(FILES)) fs.writeFileSync(path.join(dir, FILES[key].out), transpile(key, source[key]));
  const same = runCheck(dir);
  console.log(`${same.status === 0 ? 'green' : 'RED  '}  unplanted, transpiled like the plants are`);
  if (same.status !== 0) {
    bad += 1;
    console.log(`      ${firstLine(same)}`);
  }
  for (const plant of PLANTS) {
    const text = source[plant.file];
    const at = text.indexOf(plant.from);
    if (at < 0) {
      console.log(`MISSING ${plant.name}: text not in the ${plant.file} file`);
      bad += 1;
      continue;
    }
    if (text.indexOf(plant.from, at + 1) >= 0) {
      console.log(`AMBIGUOUS ${plant.name}: the text is in the ${plant.file} file twice`);
      bad += 1;
      continue;
    }
    fs.writeFileSync(path.join(dir, FILES[plant.file].out), transpile(plant.file, text.slice(0, at) + plant.to + text.slice(at + plant.from.length)));
    const run = runCheck(dir);
    if (run.status === 0) bad += 1;
    console.log(`${run.status === 0 ? 'STILL GREEN' : 'red'}  ${plant.name}: ${firstLine(run)}`);
    fs.writeFileSync(path.join(dir, FILES[plant.file].out), transpile(plant.file, text));
  }
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(bad === 0 ? `mutate-edit: unplanted green, all ${PLANTS.length} plants turned the check red` : `mutate-edit: ${bad} problem(s)`);
process.exit(bad === 0 ? 0 : 1);

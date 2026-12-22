// CYCLICAL OMEGA's INSPECT and EDIT check, shown red: each plant breaks one promise in a copy of edit-model.ts or InspectCard.tsx
// (the real files are never touched: the planted source is transpiled into a temporary copy of the compile in Temp/omega-edit-out,
// kept under Temp/ so react resolves from the repo's node_modules)
// and Temp/check-cyclical-edit.cjs, pointed at the copy with CYCLICAL_EDIT_OUT, must fail on it. Unplanted it must be green
// (run first, once on the real compile and once on the transpiled copy, so the two ways of compiling are known to agree).
// Compile first (the check's header line), then: node Temp/cyclical/mutate-edit.cjs
// Under a minute is not promised: the check steps bodies a few thousand times and each plant runs it whole. Time limit 25 minutes.
const fs = require('node:fs');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');
const ts = require('typescript');
setTimeout(() => process.exit(3), 25 * 60_000).unref();

const ROOT = path.join(__dirname, '..', '..');
const BUILD = path.join(ROOT, 'Temp', 'omega-edit-out');
const CHECK = path.join(ROOT, 'Temp', 'check-cyclical-edit.cjs');
const FILES = {
  model: { src: path.join(ROOT, 'app', 'lib', 'backdrops', 'cyclical', 'edit-model.ts'), out: path.join('lib', 'backdrops', 'cyclical', 'edit-model.js') },
  card: { src: path.join(ROOT, 'app', 'components', 'backdrops', 'InspectCard.tsx'), out: path.join('components', 'backdrops', 'InspectCard.js') },
  live: { src: path.join(ROOT, 'app', 'lib', 'backdrops', 'cyclical', 'edit-live.ts'), out: path.join('lib', 'backdrops', 'cyclical', 'edit-live.js') },
  ...Object.fromEntries(
    Object.entries({ dive: 'cyclical/dive', loose: 'starfieldplus/loose', step: 'starfieldplus/step', edits: 'starfieldplus/edits', worlds: 'starfieldplus/draw-worlds', picks: 'starfieldplus/hands-picks', layers: 'starfieldplus/layers', systems: 'starfieldplus/draw-systems', scene: 'cyclical/scene-live' }).map(([key, name]) => [
      key,
      { src: path.join(ROOT, 'app', 'lib', 'backdrops', `${name}.ts`), out: path.join('lib', 'backdrops', `${name}.js`) },
    ]),
  ),
  slider: { src: path.join(ROOT, 'app', 'lib', 'backdrops', 'cyclical', 'edit-slider.ts'), out: path.join('lib', 'backdrops', 'cyclical', 'edit-slider.js') },
};
// The files are CRLF on Windows: plant against LF text.
const source = Object.fromEntries(Object.entries(FILES).map(([key, f]) => [key, fs.readFileSync(f.src, 'utf8').replace(/\r\n/g, '\n')]));

const RESET_BODIES = 'bodies: placeAll(state.rails.map((b) => ({ ...b })), state.time), ...(state.book ? { book';

const PLANTS = [
  // The four the cloud lane's prove-omega-edit.cjs had.
  { file: 'model', name: "wrong units (a planet's size in Earths read as the raw sim number)", from: 'earthsPerRadius: 12.5,', to: 'earthsPerRadius: 1,' },
  { file: 'model', name: 'an edit not setting the body loose (it stays on its rail)', from: 'function loosen(b: EditBody): void {\n  b.loose = true;\n  b.orbit = null;\n}', to: 'function loosen(b: EditBody): void {\n  void b;\n}' },
  { file: 'model', name: 'RESET leaving drift (the edited bodies kept, only marked as on rails)', from: RESET_BODIES, to: 'bodies: placeAll(state.bodies.map((b) => ({ ...b, loose: false })), state.time), ...(state.book ? { book' },
  { file: 'model', name: 'a row let out of its range (the clamp on an edit taken away)', from: 'const clamp = (value: number, row: Row): number => Math.min(row.max, Math.max(row.min, value));', to: 'const clamp = (value: number, row: Row): number => (row.max < 0 ? 0 : value);' },
  // New: RESET.
  { file: 'model', name: 'RESET leaving an added body', from: RESET_BODIES, to: "bodies: placeAll([...state.rails.map((b) => ({ ...b })), ...state.bodies.filter((b) => b.role === 'added').map((b) => ({ ...b }))], state.time), ...(state.book ? { book" },
  { file: 'model', name: 'RESET not bringing a removed moon back', from: RESET_BODIES, to: 'bodies: placeAll(state.rails.filter((r) => state.bodies.some((b) => b.id === r.id)).map((b) => ({ ...b })), state.time), ...(state.book ? { book' },
  { file: 'model', name: 'RESET keeping the count of added bodies', from: 'rails: state.rails, added: 0, bodies', to: 'rails: state.rails, added: state.added, bodies' },
  // New: what an edit does.
  { file: 'model', name: "a sun's mass edit not loosening its planets (B2: where they cannot be re-fitted, a twin's)", from: "      else loosenChildren(bodies, b.id);\n    }\n    return next;", to: "    }\n    return next;" },
  { file: 'model', name: 'a choice row accepting a word it has not got', from: "if (row.kind === 'choice' && !(row.options ?? []).some((o) => o.value === value)) return state;", to: '' },
  { file: 'model', name: 'a switch row accepting any word', from: "if (row.kind === 'switch' && typeof value !== 'boolean' && value !== 'on' && value !== 'off' && value !== 1 && value !== 0) return state;", to: '' },
  { file: 'model', name: 'a slider row accepting NaN or a word (the body goes to NaN)', from: "if ((row.kind === 'range' || row.kind === 'count') && (typeof value !== 'number' || Number.isNaN(value))) return state;", to: '' },
  { file: 'model', name: "density not following the size (a planet: radius squared, not cubed)", from: "EARTH_DENSITY) * m) / r ** 3 };", to: "EARTH_DENSITY) * m) / r ** 2 };" },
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
  { file: 'card', name: "the card drawing an svg", from: "        {card.line}\n", to: "        {card.line}<svg width=\"4\" height=\"4\" />\n" },
  { file: 'card', name: '[ RESET ] missing its data-explain', from: "{...explain('PUTS EVERY BODY BACK ON ITS RAILS', 'EVERY EDIT IN THIS SYSTEM IS UNDONE, ADDED BODIES GO')}", to: '' },
  { file: 'card', name: "a slider missing its data-explain", from: "        {...explain(row.locked ?? `SETS ${row.label} BY SLIDING`, row.tip)}\n", to: "" },
  { file: 'card', name: "a key's data-explain empty", from: "{...explain(row.locked ?? (log ? `LOWERS ${row.label} BY A TENTH` : `LOWERS ${row.label} BY ONE STEP`), row.tip)}", to: "{...explain('', row.tip)}" },
  // BODY EDITOR F2 and F3 (OMEGA-STRUCTURE's BODY-EDITOR.md, "THE SMALLEST FIX").
  { file: 'model', name: "F2: a sun\\'s MASS on the straight-line slider again (not a log row)", from: "now.m, leastM, mostM, 0.05, true)", to: "now.m, leastM, mostM, 0.05)" },
  { file: 'slider', name: 'F2: a key press on a log row moving it by its step, not a tenth', from: 'by > 0 ? row.value * NUDGE : row.value / NUDGE', to: 'row.value + by * row.step' },
  { file: 'slider', name: 'F2: the log slider read back on a straight line', from: 'row.min * (row.max / row.min) ** share', to: 'row.min + (row.max - row.min) * share' },
  // BODY EDITOR B1 (BODY-EDITOR.md, "Proofs and plants": "`loosen` for look rows").
  { file: 'model', name: 'B1: a look edit sets the body loose (loosen for look rows)', from: '  if (!isLookEdit(b, key, value) && !rails) loosen(b);', to: '  if (!rails) loosen(b);' },
  { file: 'model', name: "B1: a world made a black hole kept on its rails (counted a look edit)", from: "&& value !== 'hole' && value !== 'star');", to: "&& value !== 'star');" },
  // BODY EDITOR B2 (BODY-EDITOR.md, "Proofs and plants": "re-fit from the old mass").
  { file: 'model', name: 'B2: re-fit from the old mass', from: '  for (const c of bodies) if (c.parent === parent.id && !c.loose) refitOrLoosen(c, parent, parent.m, time);', to: '  for (const c of bodies) if (c.parent === parent.id && !c.loose) refitOrLoosen(c, parent, c.held, time);' },
  { file: 'model', name: "B2: a sun's MASS still sets its planets loose (no re-fit)", from: "      if (rails) refitChildren(bodies, b, state.time);", to: "      if (false) refitChildren(bodies, b, state.time);" },
  { file: 'model', name: 'B2: a leaving path kept on a rail', from: 'if (el === null || !(el.a < Infinity) || !(el.e < 1) || el.a * (1 - el.e) <= parent.r + b.r)', to: 'if (el === null || (el.a < Infinity && el.a * (1 - el.e) <= parent.r + b.r))' },
  { file: 'model', name: 'B2: a path into its sun kept on a rail', from: ' || el.a * (1 - el.e) <= parent.r + b.r) return null;', to: ') return null;' },
  { file: 'model', name: 'B2: the rail started from the wrong moment', from: 'm0: el.mean - n * time, n };', to: 'm0: el.mean, n };' },
  { file: 'model', name: "B2: a twin's sun re-fitted (its second sun has no rail)", from: "((LINKED.has(key) && b.role !== 'sun') || state.rails.filter((r) => r.role === 'sun').length === 1)", to: "true" },
  // 2026-12-12 (Luke, PHO-23 I's card: ICE read 9.93 g/cm3).
  { file: 'model', name: "DENSITY: one mass scale for every world (ICE 9.93 back)", from: "  const made = madeList(state).find((one) => one.id === b.id) ?? b.made ?? b;\n", to: "  return UNITS.earthsPerMass;\n  const made = madeList(state).find((one) => one.id === b.id) ?? b.made ?? b;\n" },
  { file: 'model', name: 'DENSITY: ice as dense as rock', from: 'ice: 1.9,', to: 'ice: 5.51,' },
  { file: 'model', name: "DENSITY: a world's MASS edit set on the old scale", from: "m / (heavy(b) ? EARTHS_PER_SUN : earthsPerMassOf(state, b));\n  const size", to: "m / (heavy(b) ? EARTHS_PER_SUN : UNITS.earthsPerMass);\n  const size" },
  { file: 'model', name: "SPIN: its unit back to 'TURNS/MIN'", from: "'TURNS A MINUTE'", to: "'TURNS/MIN'" },
  { file: 'model', name: 'SPIN: no DAY row', from: "    if (b.spin !== 0) rows.push(worked('day',", to: "    if (false) rows.push(worked('day'," },
  { file: 'model', name: "TYPE: a new material leaving the size alone (the density stuck)", from: "    r = Math.min(Math.max(most, r), Math.max(Math.min(least, r), size));\n", to: "    void size;\n" },
  { file: 'model', name: "TYPE: the cube root the wrong way round", from: "r * Math.cbrt(was / dense);", to: "r * Math.cbrt(dense / was);" },
  { file: 'model', name: "TYPE: the mass moved instead of the size", from: "r = Math.min(Math.max(most, r), Math.max(Math.min(least, r), size));", to: "m *= dense / was;" },
  { file: 'model', name: 'B9: ROUND ORBIT at the speed of a body leaving (the root of 2)', from: 'Math.sqrt((G * parent.m) / away)', to: 'Math.sqrt((2 * G * parent.m) / away)' },
  { file: 'model', name: 'B9: ROUND ORBIT set going the other way round', from: 'unit(cross(unit(n), r))', to: 'unit(cross(r, unit(n)))' },
  { file: 'model', name: 'B9: ROUND ORBIT letting it loose (not a rail edit)', from: "'tilt', 'round']);", to: "'tilt']);" },
  { file: 'card', name: "B9: the ROUND ORBIT key not drawn", from: "    if (option === undefined) return <span className=\"inspect-control\" />;\n", to: "    return <span className=\"inspect-control\" />;\n" },
  { file: 'model', name: "F3: a mass edit leaving the size alone (density not held)", from: "    else if (held === 'density') r = now.r * Math.cbrt(m / now.m);\n", to: "" },
  // BODY EDITOR B6 (docs/lanes/body-editor-b6/BRIEF.md, "Proof").
  { file: 'model', name: 'B6: the held row moved (SIZE held, a MASS edit swells it)', from: "    else if (held === 'density') r = now.r * Math.cbrt(m / now.m);", to: '    else r = now.r * Math.cbrt(m / now.m);' },
  { file: 'model', name: 'B6: SIZE leaving MASS alone with DENSITY held', from: "    if (held === 'density') m = now.m * (r / now.r) ** 3;\n", to: '' },
  { file: 'model', name: 'B6: the held row can be changed', from: "row.kind === 'worked' || row.locked !== undefined) return state;", to: "row.kind === 'worked') return state;" },
  { file: 'model', name: 'B6: a row pushed on past where the held one can stay', from: "  if (key === 'mass' && held === 'density') within(", to: "  if (key === 'mass' && held === null) within(" },
  { file: 'model', name: "B6: a sun's heat not following its MASS", from: "  if (byRule && (was === 'star' || b.type === 'star')) b.heat", to: '  if (false) b.heat' },
  { file: 'model', name: "B6: a sun's heat the rule's own, not moved from what it had", from: '  const off = b.heat <= 0 && by < 0 ? 0 : b.heat - by;', to: '  const off = 0;' },
  { file: 'model', name: 'B6: a sun under the rule stops at its floor', from: '  return (0.55 + 0.42 * m) * Math.cbrt(suns / m);', to: '  return 0.55 + 0.42 * m;' },
  { file: 'model', name: 'B6: a sun follows on after its SURFACE is set by hand', from: "  if ((key === 'kelvin' || key === 'class') && ruled(state, b)) state.book?.own.add(id);\n", to: '' },
  { file: 'model', name: 'B6: GRAVITY by the size, not its square', from: 'earths / across ** 2)', to: 'earths / across)' },
  { file: 'model', name: 'B6: ESCAPE without the root', from: '11.19 * Math.sqrt(earths / across)', to: '(11.19 * earths) / across' },
  { file: 'model', name: 'B6: the line crossed one way only (a starved star burns on)', from: "  if (b.type === 'star' && !burns) {", to: "  if (b.type === 'dwarf' && !burns) {" },
  { file: 'model', name: 'B6: a gas world never lights', from: "  if (b.type === 'gas' && burns) return 'star';\n", to: '' },
  { file: 'model', name: 'B6: rock lights too', from: "  if (b.type === 'gas' && burns) return 'star';", to: "  if (b.type !== 'dwarf' && burns) return 'star';" },
  { file: 'model', name: "B6: a new star weighed on its world's own scale (the MASS jumps)", from: '  b.type = to;\n  setShown(state, b, now.m, now.r);\n', to: '  b.type = to;\n' },
  { file: 'model', name: 'B6: nothing falls in at the top of DENSITY', from: "  if (shownOf(state, b).d >= COLLAPSES_AT * (1 - 1e-9)) return 'hole';\n", to: '' },
  { file: 'model', name: 'B6: the top of DENSITY under a white dwarf', from: 'export const COLLAPSES_AT = 1000;', to: 'export const COLLAPSES_AT = 30;' },
  { file: 'model', name: 'B6: AS MADE leaves the kind', from: '  const byItself = here.type !== made.type && state.book?.forced.has(id) === false;', to: '  const byItself = false;' },
  // The feedback of 2026-12-22 (docs/lanes/body-editor-b6/FEEDBACK.md).
  { file: 'model', name: 'FEEDBACK: what followed MASS left behind by AS MADE (the way back by the cube root)', from: "([...hand].every((one) => one === 'kelvin') || (key", to: "(false || (key" },
  { file: 'model', name: 'FEEDBACK: the held row stays, home or not (two rows push each other away for ever)', from: "const stay = others.find(([, home]) => home)?.[0] ?? (held", to: "const stay = (held" },
  { file: 'model', name: 'FEEDBACK: AS MADE on MASS takes a SURFACE set by hand with it', from: "const heat = hand.has('kelvin') && here.type === made.type ? here.heat : made.heat;", to: "const heat = made.heat;" },
  { file: 'model', name: "FEEDBACK: a row that follows a MASS at home has no key", from: "row.follows === 'mass' && massOff)", to: "row.follows === 'mass')" },
  { file: 'model', name: 'FEEDBACK: a rock made a STAR by hand goes dark as a gas giant', from: "return made === undefined || heavyKind(made.type)", to: "return made !== undefined || heavyKind(b.type)" },
  { file: 'model', name: 'FEEDBACK: a gas world by hand that lit goes dark as rock', from: "    if (kind === 'star') state.book?.lit.add(b.id);\n", to: '' },
  { file: 'model', name: 'FEEDBACK: a gas world lit by its SIZE says it follows MASS', from: "(b.type === 'star' || b.type === 'gas') && untouched(state, b.id)) state.book?.own.add(b.id);", to: "b.type === 'star' && untouched(state, b.id)) state.book?.own.add(b.id);" },
  { file: 'model', name: 'FEEDBACK: a fallen body says nothing of the way back', from: "(state.book.fell.has(id) ? { link: FELL_IN } : {})", to: "{}" },
  { file: 'loose', name: 'A: a system off its rails drawn as thrown bodies again', from: "if (parts.get(key(-1, -1))?.kind !== SUN) found.delete(k);", to: 'found.delete(k);' },
  { file: 'step', name: 'A: the camera a step behind the world', from: '    state.camera.x += visitedAt.x - x;\n', to: '' },
  { file: 'step', name: 'A: the visit of a system off its rails ends', from: '!canVisit(sb, state.visit.system, state.visit.planet)) {\n    if (sb', to: "sb.how[state.visit.system] === 1) {\n    if (sb" },
  { file: 'dive', name: 'A: the camera backs off as the world swells', from: '  visit.shown *= by;\n', to: '  if (by > 0) return;\n' },
  { file: 'edits', name: 'A: a rocky world grown past the line is a banded one', from: 'bands.get(planet) ?? planet.radius > 0.36;', to: 'planet.radius > 0.36;' },
  { file: 'live', name: 'A: a look edited off the rails not drawn', from: 'f.look = { ...f.look, ...look };', to: 'void f;' },
  { file: 'live', name: 'A: a card shut and opened again is ADDED PLANET 1', from: '    if (shut !== null) for (const [id, f] of shut.bound) if (f === picked.free) return at(shut, id);\n', to: '' },
  { file: 'loose', name: 'A: a rewind leaves its worlds where they were', from: '    back(w.planet, w.rail, w.radius);\n    for (const m of w.moons)', to: '    for (const m of w.moons)' },
  { file: 'loose', name: 'A: RESET leaves its sun where it drifted', from: 'if (first !== undefined) state.sb.off.set(first.off, k * 3);', to: 'void first;' },
  { file: 'live', name: 'A: RESET flies off from the world', from: '  dropLoose(galaxy, live.k, true);\n', to: '  dropLoose(galaxy, live.k, true);\n  galaxy.visit = null;\n' },
  { file: 'scene', name: 'A: a saved scene forgets which body is which', from: '...(f.part === undefined ? {} : {', to: '...(f.part !== undefined ? {} : {' },
  { file: 'systems', name: 'A: a world gone far out is not drawn', from: 'farthest(sb, k, system.reach) / system.reach', to: '1' },
  { file: 'systems', name: 'A: a world gone far out drifts off the middle', from: '(system.reach * out * sunTrue * focal))', to: '(system.reach * sunTrue * focal))' },
  { file: 'live', name: 'REVIEW: a rewind leaves the open card dead', from: 'function refresh(live: EditLive, galaxy: StarState): void {\n  backOnRails(live, galaxy);\n', to: 'function refresh(live: EditLive, galaxy: StarState): void {\n' },
  { file: 'loose', name: 'REVIEW: a rewind leaves the TYPE and AIR set off the rails', from: '    one.back();\n    all.delete(j);\n', to: '    all.delete(j);\n' },
  { file: 'loose', name: "REVIEW: a world's look lost while its sun is a hole", from: 'if (j !== k && state.sb.how[j] === GONE) continue;', to: 'if (j !== k && state.sb.loose?.has(j)) continue;' },
  { file: 'loose', name: 'REVIEW: a rewind between two edits off the rails keeps the later look', from: 'if (worlds.every((look, p) => set.get(p) === look)) return;', to: 'if (worlds.every((look, p) => look === undefined || set.has(p))) return;' },
  { file: 'live', name: 'REVIEW: a card shut takes the camera back when opened', from: '    live.hold = live.visit = live.seen = null;\n    if', to: '    if' },
  { file: 'live', name: "REVIEW: RESET leaves a rewind's copies flying", from: '  for (const f of sb.free) if (f.part?.k === live.k) f.alive = false;\n', to: '' },
  { file: 'loose', name: "REVIEW: a loose system leaks into a galaxy opened afresh", from: '  if (other === undefined) return;\n', to: '  if (true) return;\n' },
  { file: 'live', name: 'REVIEW: a loaded scene has no card for its worlds', from: '  if (live === undefined) return fromParts(galaxy, k);', to: '  if (live === undefined) return null;' },
  { file: 'live', name: "REVIEW: a loaded system's made numbers read off its rails", from: '  dropLoose(galaxy, k);\n  const es', to: '  const es' },
  { file: 'model', name: 'REVIEW: ICE pressed by hand says nothing', from: "parts.push(`MADE OF ${b.type === 'ice' ? 'ICE' : 'ROCK'}`);", to: 'void 0;' },
  { file: 'step', name: 'B: a world swallowed under the visit: left, not flown to its sun', from: 'looseBody(sb, state.visit.system, state.visit.planet) === undefined) goTo', to: 'looseBody(sb, state.visit.system, state.visit.planet) !== undefined) goTo' },
  { file: 'loose', name: 'C: the label counts the drawn moons only', from: '  return drawn + more;', to: '  return drawn;' },
  { file: 'loose', name: 'C: off its rails the label counts the moons as made', from: '  if (parts !== undefined) {\n    let n = 0;', to: '  if (parts !== undefined && k < 0) {\n    let n = 0;' },
  { file: 'layers', name: 'C: rails drawn for moons that have fallen in', from: ' && body.orbit.lost !== true', to: '' },
  { file: 'picks', name: "a sun behind a world's face pointed at through it", from: '      best = n;\n    }\n  }\n', to: '    }\n  }\n' },
  { file: 'model', name: 'KINDS: rock or ice by cold alone again', from: "      if (groundOf(b) === 'ice') b.type = 'ice';\n      continue;\n", to: '' },
  { file: 'model', name: "KINDS: the line says what it is made of, not its ground", from: '  const ground = groundOf(b);\n  // (An', to: '  const ground = undefined as WorldKind | undefined;\n  // (An' },
  { file: 'model', name: "KINDS: the ground's word left as it was after an edit", from: 'worldBasics({ id: b.id, kind, air: b.air,', to: 'worldBasics({ id: b.id, kind, air: 0.01,' },
  { file: 'model', name: 'B6: AS MADE a rounding off', from: '  if (!differs(b.r, made.r)) b.r = made.r;\n', to: '' },
  { file: 'model', name: 'B6: RESET leaves a row held', from: '    for (const kept of [state.book.held, state.book.own, state.book.forced, state.book.hand, state.book.heat, state.book.fell, state.book.lit]) kept.clear();\n', to: '' },
  { file: 'live', name: 'B6: RESET leaves the kind (the sky keeps the star)', from: '  live.es = reset(skyState(galaxy, live.k));\n', to: '' },
  { file: 'live', name: 'B6: a flash each time over the line', from: '  if (last !== undefined && galaxy.sb.flashes.includes(last)) return;\n', to: '  void last;\n' },
  { file: 'live', name: 'B6: no flash', from: '  flash(galaxy.sb, f, LIT_FLASH, f.heat);\n', to: '' },
  { file: 'live', name: "B6: a starved sun pulling as a planet's weight", from: 'kindOf(b) !== PLANET || plainScale(b) ? b.m', to: 'kindOf(b) !== PLANET ? b.m' },
  { file: 'live', name: 'B6: the camera held where a loose sun is, not where it is drawn', from: '(body as Free).of !== undefined) ? seenPlace(galaxy, body, { x: 0, y: 0, z: 0 }) :', to: '(body as Free).of !== undefined) ? body :' },
  { file: 'live', name: 'B6: a loose sun left under a cell', from: '  if (!changed && !lost && (world || away <= want)) return;\n', to: '  if (want > 0) return;\n' },
  { file: 'model', name: 'B6: ice reads rock round a hotter sun', from: 'lookType(one) !== undefined)) b.type = made;', to: 'lookType(one) !== undefined)) void made;' },
  { file: 'model', name: 'B6: a collapse one way only', from: '  if (fell !== undefined && ', to: '  if (fell !== undefined && number < 0 && ' },
  { file: 'live', name: 'B6: a dark sun reopened as a small rock', from: '  const dark = darkSuns.has(f);', to: '  const dark = false;' },
  { file: 'card', name: 'B6: the held row drawn with its keys on', from: '  const locked = row.locked !== undefined;', to: '  const locked = false;' },
  { file: 'card', name: 'B6: no line saying what moves together', from: "card.link !== undefined && (", to: "card.link === '' && (" },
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
/** Each plant in a copy of the compile of its own, a few side by side (`--jobs`; `--only <words>`: the plants whose name has them). */
const option = (name, fallback) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : fallback);
const chosen = PLANTS.filter((plant) => plant.name.includes(option('--only', '')));
const runAside = (out) =>
  new Promise((done) => {
    const child = spawn(process.execPath, [CHECK], { env: { ...process.env, CYCLICAL_EDIT_OUT: out }, timeout: 5 * 60_000 });
    const said = { stdout: '', stderr: '' };
    for (const stream of ['stdout', 'stderr']) child[stream].on('data', (data) => (said[stream] += data));
    child.on('close', (status) => done({ status, ...said }));
  });
async function main() {
  let bad = 0;
  try {
    const real = runCheck(BUILD);
    console.log(`${real.status === 0 ? 'green' : 'RED  '}  unplanted, the real compile: ${real.stdout.split('\n').filter((l) => l.trim()).pop() ?? ''}`);
    if (real.status !== 0) {
      bad += 1;
      console.log(`      ${firstLine(real)}`);
    }
    const plain = path.join(dir, 'plain');
    fs.cpSync(BUILD, plain, { recursive: true });
    for (const key of Object.keys(FILES)) fs.writeFileSync(path.join(plain, FILES[key].out), transpile(key, source[key]));
    const same = runCheck(plain);
    console.log(`${same.status === 0 ? 'green' : 'RED  '}  unplanted, transpiled like the plants are`);
    if (same.status !== 0) {
      bad += 1;
      console.log(`      ${firstLine(same)}`);
    }
    let next = 0;
    const work = async () => {
      while (next < chosen.length) {
        const n = next++;
        const plant = chosen[n];
        const text = source[plant.file];
        const at = text.indexOf(plant.from);
        if (at < 0 || text.indexOf(plant.from, at + 1) >= 0) {
          console.log(`${at < 0 ? 'MISSING' : 'AMBIGUOUS'} ${plant.name}: the text is ${at < 0 ? 'not in' : 'twice in'} the ${plant.file} file`);
          bad += 1;
          continue;
        }
        const own = path.join(dir, `p${n}`);
        fs.cpSync(plain, own, { recursive: true });
        fs.writeFileSync(path.join(own, FILES[plant.file].out), transpile(plant.file, text.slice(0, at) + plant.to + text.slice(at + plant.from.length)));
        const run = await runAside(own);
        if (run.status === 0) bad += 1;
        console.log(`${run.status === 0 ? 'STILL GREEN' : 'red'}  ${plant.name}: ${firstLine(run)}`);
        fs.rmSync(own, { recursive: true, force: true });
      }
    };
    await Promise.all(Array.from({ length: Math.max(1, Number(option('--jobs', '3'))) }, work));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  console.log(bad === 0 ? `mutate-edit: unplanted green, all ${chosen.length} plants turned the check red` : `mutate-edit: ${bad} problem(s)`);
  process.exit(bad === 0 ? 0 : 1);
}
main();

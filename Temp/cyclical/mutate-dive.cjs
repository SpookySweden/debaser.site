// CYCLICAL OMEGA's dive, shown red (R1206-08, SPEC-starfield-3 push 2a): each plant breaks one promise in a fresh compile and
// Temp/check-cyclical-dive.cjs must fail on it; the compile is restored after each. Compiles its own copy
// (Temp/cyclical/dive-plant-out), so the check's own compile is never touched:
//   node Temp/cyclical/mutate-dive.cjs [part of a plant's name] [--part 2/4]   (a part: every 4th plant, in a compile of its own)
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 22 * 60_000).unref();
const PART = process.argv.includes('--part') ? process.argv[process.argv.indexOf('--part') + 1].split('/').map(Number) : null;
const ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(__dirname, PART === null ? 'dive-plant-out' : `dive-plant-out-${PART[0]}`);
const CHECK = path.join(ROOT, 'Temp', 'check-cyclical-dive.cjs');
const ROLLS = path.join(ROOT, 'Temp', 'check-omega-rolls.cjs');

const tsc = spawnSync(
  'npx',
  [
    'tsc',
    'app/lib/backdrops/cyclical/dive.ts',
    'app/lib/backdrops/cyclical/def.ts',
    'app/lib/backdrops/starfieldplus/def.ts',
    'app/lib/backdrops/backdrop.worker.ts',
    'app/lib/backdrops/knobs.ts',
    'app/lib/backdrops/wheel.ts',
    'app/lib/backdrops/engine.ts',
    '--outDir', OUT, '--rootDir', 'app/lib', '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop', '--strict',
  ],
  { cwd: ROOT, encoding: 'utf8', shell: true },
);
if (tsc.status !== 0) {
  console.log(`mutate-dive: the compile failed\n${tsc.stdout}${tsc.stderr}`);
  process.exit(2);
}

const DIVE = 'backdrops/cyclical/dive.js';
const WORKER = 'backdrops/backdrop.worker.js';
const GALAXIES = 'backdrops/cyclical/galaxies.js';
const AIM = 'backdrops/cyclical/aim-path.js';
const EDIT = 'backdrops/cyclical/edit-live.js';
const STRUCT = 'backdrops/cyclical/structure.js';
const EDITS = 'backdrops/starfieldplus/edits.js';
// The word `require`, in parts: a plant's text is code for the compile, not this script's own (heavy-step reads those).
const NEED = ['req', 'uire'].join('');
// Each plant: the file, then `from` (a string, or a RegExp) and `to`.
const PLANTS = [
  // Card 1, the speed selector: RUNNING is measured from the world's own time, not copied from what was asked.
  { name: 'card 1: RUNNING copied from ASKED', file: DIVE, from: 'const pace = (moved * 1000) / (real - was);', to: 'const pace = clock.pace;' },
  { name: 'card 1: FRAME never measured', file: DIVE, from: 'PACE_METER.frameMs = PACE_METER.frameMs === 0 ? cost :', to: 'PACE_METER.frameMs = 0 * cost; void 0 ||' },
  // Luke's rules for 2a (the coordinator, R1206-08: "red first: gates toggled globally, atlas written to STARFIELDPLUS's store,
  // a hand-over that cuts").
  { name: 'a dive turns a STARFIELDPLUS switch off for everyone', file: DIVE, from: 'state.galaxy = galaxy;', to: `${NEED}('../starfieldplus/layers').LAYERS.on = false;\n    state.galaxy = galaxy;` },
  { name: "the HOME galaxy's atlas goes to STARFIELDPLUS's store (made without OMEGA's)", file: DIVE, from: /\{ atlas: \w+\.OMEGA_ATLAS\.of\('home'\), features \}/, to: '{ features }' },
  { name: 'a galaxy made with no atlas at all', file: DIVE, from: /atlas: \w+\.OMEGA_ATLAS\.of\(`g\$\{seed\}`\)/, to: 'atlas: null' },
  // Push 2b: a galaxy of its own per dot (the SPEC's "red first: wrong seed").
  { name: 'wrong seed: the dot\'s index, not where it started', file: GALAXIES, from: /const \[c, r\] = \(0, exports\.patchOf\)\(matter\.qx\[i\], matter\.qy\[i\]\);\s*return patchSeed\(u, n, c, r\);/, to: 'return patchSeed(u, n, i % 94, 0);' },
  { name: 'wrong seed: the cycle left out', file: GALAXIES, from: 'CYCLICAL_SEED, 12, u, n, c, r)', to: 'CYCLICAL_SEED, 12, u, 0, c, r)' },
  { name: 'wrong seed: another hash', file: GALAXIES, from: 'CYCLICAL_SEED, 12, u, n, c, r)', to: 'CYCLICAL_SEED, 14, u, n, c, r)' },
  { name: 'home is not STARFIELDPLUS\'s own universe', file: DIVE, from: /if \(seed === \w+\.HOME_SEED\)/, to: 'if (false)' },
  { name: 'every galaxy is the HOME galaxy (push 2a\'s)', file: GALAXIES, from: 'function patchSeed(u, n, c, r) {', to: 'function patchSeed(u, n, c, r) {\n    return exports.HOME_SEED;' },
  { name: 'one atlas for every galaxy', file: DIVE, from: /OMEGA_ATLAS\.of\(`g\$\{seed\}`\)/, to: "OMEGA_ATLAS.of('home')" },
  { name: 'nothing kept: every dive makes its galaxy again', file: GALAXIES, from: /if \(kept !== undefined\)\s*return kept;/, to: '' },
  // OMEGA-STRUCTURE part 8, HOOK-UP (section 7's re-pin, section 16).
  { name: 'STRUCTURE: HOME_ISLANDS off still draws the islands', file: STRUCT, from: /if \(!exports\.HOME_ISLANDS\.on\)\s*return null;/, to: '' },
  { name: 'STRUCTURE: HOME without its span', file: DIVE, from: 'span: home.span, ', to: '' },
  { name: 'STRUCTURE: a galaxy of its own without its span', file: DIVE, from: 'systems, holes, span, portrait', to: 'systems, holes, portrait' },
  { name: 'STRUCTURE: the galaxies named by LOW patches again', file: GALAXIES, from: 'exports.patchOf = places_1.highPatchOf;', to: 'exports.patchOf = (qx, qy) => { const [c, r] = (0, places_1.highPatchOf)(qx, qy); return [Math.floor(c / 2), Math.floor(r / 2)]; };' },
  { name: 'STRUCTURE: HOME only in one patch', file: GALAXIES, from: /if \(isHomePatch\(c, r\)\)/, to: 'if (c === 95 && r === 47)' },
  { name: 'STRUCTURE: every galaxy a spiral (the kind never told)', file: GALAXIES, from: 'SPECS.set(seed, spec);', to: '' },
  { name: 'STRUCTURE: a knot seat not a giant with its own heart', file: GALAXIES, from: 'if (seat >= 0)', to: 'if (false)' },
  { name: 'STRUCTURE: a galaxy made ahead without its kind', file: DIVE, from: /\(0, galaxies_1\.rememberGalaxy\)\(seed, \(0, galaxies_1\.specOfDot\)\(cosmos\.cycle, cosmos\.cycle\.matter, a\.idx\[k\], seed\)\);/, to: '' },
  { name: 'STRUCTURE: the galaxy made without its structure (no readings)', file: DIVE, from: 'structure_1.STRUCTURE_OF.set(sky, structure);', to: '' },
  { name: 'STRUCTURE: the galaxy left unsaid: no kind reading', file: STRUCT, from: "{ id: 'kind', label: 'KIND'", to: "{ id: 'kindx', label: 'KIND'" },
  { name: 'STRUCTURE: the width halved', file: STRUCT, from: "value: s.acrossLy, most: s.acrossLy, quiet }", to: "value: s.acrossLy / 2, most: s.acrossLy, quiet }" },
  { name: 'STRUCTURE: a dwarf with a heart in its words', file: STRUCT, from: 'value: s.heart?.suns ?? 0,', to: 'value: s.heart?.suns ?? 4e6,' },
  { name: 'STRUCTURE: the distance from the sun, not the heart', file: STRUCT, from: 'const fromHeart = Math.hypot(sun.x, sun.y, sun.z) * layout_1.LY_PER_UNIT;', to: 'const fromHeart = Math.hypot(sun.x - 50, sun.y, sun.z) * layout_1.LY_PER_UNIT;' },
  { name: 'STRUCTURE: the next sun counts itself', file: STRUCT, from: /if \(j === k\)\s*continue;/, to: '' },
  { name: 'STRUCTURE: AU not scaled', file: STRUCT, from: 'value: planet.a * AU_PER_UNIT,', to: 'value: planet.a,' },
  { name: 'STRUCTURE: TO THE HEART flies to the last court sun', file: STRUCT, from: 's.court.find(', to: 's.court.slice().reverse().find(' },
  { name: 'STRUCTURE: TO THE HEART looks away from the heart', file: STRUCT, from: 'Math.atan2(-at.x, -at.z) + 0.6', to: 'Math.atan2(-at.x, -at.z) + 3.1' },
  { name: 'STRUCTURE: TO THE HEART in a dwarf flies anyway', file: STRUCT, from: /if \(s\.heart === null\)\s*return null;/, to: 'if (s.heart === null) return { system: 0, yaw: 0, pitch: 0 };' },
  { name: 'STRUCTURE: TO THE HEART ignored', file: DIVE, from: 'if (action === structure_1.TO_HEART) {', to: 'if (false) {' },
  { name: 'STRUCTURE: aim lost at a fixed 1500', file: 'backdrops/cyclical/aim-ahead.js', from: 'const lost = sb.edge ?? LOST;', to: 'const lost = LOST;' },
  // The dive and the climb: OMEGA's one road (DIVE.md part 1). Those with `rolls` are check-omega-rolls's to catch.
  { name: 'ROAD: the galaxy drawn in the middle, not under the pointer', rolls: true, file: DIVE, from: /visit\.off = \{ x: at\.x - [^}]*\};/, to: 'visit.off = { x: 0, y: 0 };' },
  { name: 'ROAD: the web not put where the galaxy was', rolls: true, file: DIVE, from: /root\.cam = \(0, \w+\.camForDot\)\(cosmos, state\.dot, z, at\.x, at\.y, env\);/, to: '' },
  { name: 'ROAD: rolling out never gets to the web', rolls: true, file: DIVE, from: 'return visit.zoom > far * 1.0001 && visit.shown >= far;', to: 'return false;' },
  { name: 'ROAD: rolling in never gets into a galaxy', rolls: true, file: DIVE, from: /if \(state\.fade > exports\.DIVE\.unseen && \(/, to: 'if (false && (' },
  { name: 'ROAD: the web drawn over a galaxy', rolls: true, file: DIVE, from: 'drawAround(state, values, pixels, palette, env);\n    if (state.aimPath', to: "drawAround(state, values, pixels, palette, env);\n    if (galaxy.outer.p > 0.9) sim_2.cyclicalEngine.render(state.cosmos, values, pixels, palette, env);\n    if (state.aimPath" },
  { name: 'ROAD: your own galaxy drawn twice, as one of those round it', file: DIVE, from: /at\.x, at\.y, env\), state\.dot\);/, to: 'at.x, at.y, env), -1);' },
  { name: 'ROAD: the galaxies round it never drawn', file: DIVE, from: 'drawAround(state, values, pixels, palette, env);\n    if (state.aimPath', to: 'if (state.aimPath' },
  { name: 'ROAD: the galaxies round it drawn all the way in', file: DIVE, from: 'galaxy.outer.p <= exports.AROUND.from || ', to: '' },
  { name: 'the wheel dives at any zoom', file: DIVE, from: / && state\.cosmos\.root\.camTo\.z >= \w+\.ZOOM\.most \* 0\.999/, to: '' },
  { name: 'the + key aims as narrowly as the wheel', file: DIVE, from: 'Math.min(env.w, env.h) / 2', to: 'exports.DIVE.reach' },
  { name: 'the wheel reaches as far as the + key', file: DIVE, from: /pointer !== null \? exports\.DIVE\.reach :/, to: 'pointer !== null ? 1e9 :' },
  { name: 'the galaxies without SKY SOUND', file: DIVE, from: 'const features = { skySound: true,', to: 'const features = { skySound: false,' },
  // Push 3 (SPEC: "Red first: phase ignored, holes shrinking, POINT B stepping"; D7 turns the last round: POINT B frozen inside).
  { name: 'the phase ignored (the knobs as they are)', file: DIVE, from: /if \(phase === null \|\| phase === undefined\)\s*return values;\s*if \(phase\.own !== values\)/, to: 'return values;\n    if (phase.own !== values)' },
  { name: 'the galaxy made without its age', file: DIVE, from: 'features, age }', to: 'features }' },
  { name: 'the stage never read again inside', file: DIVE, from: /\n\s*rephase\(state, values, env\);/, to: '\n' },
  { name: 'the shared phase, not the dot\'s own (every dot read as dot 0)', file: DIVE, from: /fateAt\)\(cosmos\.cycle, dot, FATE_BUF\)/, to: 'fateAt)(cosmos.cycle, 0, FATE_BUF)' },
  { name: 'holes shrinking as it ages (R3 given the age backwards)', file: DIVE, from: /ageStars\)\(galaxy, age\);/, to: 'ageStars)(galaxy, age === undefined ? undefined : 1 - age);' },
  { name: 'POINT B frozen inside a galaxy (a spent or swallowed dot not stepped)', file: DIVE, from: /(\w+)\.starfieldplusEngine\.step\(galaxy, gv, env\);/, to: "if (state.phase == null || (state.phase.place.stage !== 'spent' && state.phase.place.stage !== 'swallowed')) $1.starfieldplusEngine.step(galaxy, gv, env);" },
  { name: 'a galaxy ages with the cosmos as you watch', file: DIVE, from: /const yours = [^;]*;/, to: 'const yours = true;' },
  { name: 'SANDBOX\'s time never ages a galaxy', file: DIVE, from: /const yours = [^;]*;/, to: 'const yours = false;' },
  { name: 'no bars inside a galaxy', file: DIVE, from: /const bars = cosmos/, to: 'const bars = []' },
  { name: 'the bars stopped inside a galaxy', file: DIVE, from: /if \(same\)\s*\w+\.cyclicalEngine\.step\(cosmos, values, still\);/, to: '' },
  { name: 'the galaxy\'s clock shown though time is sped up', file: DIVE, from: /if \(!sped\)/, to: 'if (true)' },
  { name: 'GALAXY said as the dive begins', file: DIVE, from: /if \(state\.rung !== 'galaxy' \|\| galaxy === null\)\s*return 0;/, to: "if (state.rung === 'cosmos' || galaxy === null) return 0;" },
  { name: 'PLANET said as you set off', file: DIVE, from: /return visit\.arrive < 1 \? 2 : 3;/, to: 'return 3;' },
  { name: 'GALAXY said on the way back out to the sun', file: DIVE, from: /if \(visit\.arrive < 1 && state\.arrived !== visit\.system\)/, to: 'if (visit.arrive < 1 && (visit.planet < 0 || state.arrived !== visit.system))' },
  { name: 'SYSTEM said on the way to another', file: DIVE, from: /if \(visit\.arrive < 1 && state\.arrived !== visit\.system\)/, to: 'if (false)' },
  { name: 'SYSTEM said as you roll in', file: DIVE, from: /Math\.max\(visit\.zoom, visit\.shown\)/, to: 'visit.zoom' },
  { name: 'a galaxy made ahead all at once', file: GALAXIES, from: /const until = now\(\) \+ ms;/, to: 'const until = Infinity;' },
  { name: 'HOME left to the dive', file: GALAXIES, from: /\(0, \w+\.homeAhead\)\([^)]*\)/, to: 'false' },
  { name: 'the galaxy in a dive\'s first frames', file: DIVE, from: /unseen: 3,/, to: 'unseen: 0,' },
  { name: 'the galaxy stepped in the frame it is made in', file: DIVE, from: /if \(state\.rung !== 'in' \|\| state\.fade > 0\)\s*/, to: '' },
  { name: 'nothing warmed up', file: DIVE, from: /exports\.WARM\.drawn \+= 1;/, to: '' },
  { name: 'the scale never says PLANET', file: DIVE, from: /if \(visit\.planet >= 0\)\s*return visit\.arrive < 1 \? 2 : 3;/, to: '' },
  { name: 'the readings drawn among the window\'s meters', file: DIVE, from: 'SCALES.length - 1, quiet: true }', to: 'SCALES.length - 1 }' },
  { name: 'the readout keeps the cosmos\'s time line inside a galaxy', file: 'backdrops/cyclical/readout.js', from: 'rate: rate === undefined ? null : rate,', to: 'rate: null,' },
  { name: 'PARTY turns SKY SOUND up', file: 'backdrops/cyclical/def.js', from: "unit: '%', party: [0, 0] }", to: "unit: '%', party: [0, 60] }" },
  // D9 (a), the prefetch.
  { name: 'nothing made ahead (the prefetch never asked)', file: DIVE, from: /if \(state\.rung === 'cosmos'\)\s*lookAhead\(state, values, env\);/, to: '' },
  { name: 'made ahead far out (no zoom gate)', file: DIVE, from: /newPrefetch\)\(\{ reach: ([\w.]+) \}\)/, to: 'newPrefetch)({ reach: $1, zoomShare: 0 })' },
  { name: 'the HOME galaxy made ahead', file: GALAXIES, from: /if \(seed === [\w.]+HOME_SEED \|\| /, to: 'if (' },
  { name: 'made again on every step (the keep not asked)', file: GALAXIES, from: /\|\| \(0, \w+\.has\)\(GALAXIES, seed\)/, to: '' },
  // The pointer's word for a galaxy and the corner's, one word (fate.ts's).
  { name: 'WORDS: the pointer goes by the burn again', file: 'backdrops/cyclical/sim.js', from: /const stage = home \? '' : [^\n]*/, to: "const stage = home ? '' : ` · ${state.rails.friction[dot] >= exports.KNOT.burning ? 'BURNING' : 'SPENT'}`;" },
  { name: 'WORDS: the corner says a word of its own', file: 'backdrops/cyclical/fate.js', from: 'const stage = stageWord(place.stage);', to: "const stage = place.stage === 'unlit' ? 'NOT LIT YET' : stageWord(place.stage);" },
  { name: 'WORDS: the pointer gives HOME a stage', file: 'backdrops/cyclical/sim.js', from: /const stage = home \? '' :/, to: 'const stage =' },
  { name: 'WORDS: the pointer reads another galaxy', file: 'backdrops/cyclical/sim.js', from: /fateAt\)\(cycle, dot,/, to: 'fateAt)(cycle, 0,' },
  { name: 'the first dots in the list weighed, not the nearest', file: 'backdrops/cyclical/sim.js', from: /if \(!\(d < far\)\)\s*continue;/, to: 'continue;' },
  // Push 4, LIVE GRAVITY (section 11).
  { name: "an OMEGA galaxy keeps STARFIELDPLUS's cap", file: DIVE, from: 'galaxy.sb.mostFree = exports.LIVE_MOST;', to: '' },
  { name: "an OMEGA galaxy keeps STARFIELDPLUS's own step", file: DIVE, from: /galaxy\.sb\.stepper = [^;]*;/, to: '' },
  { name: 'planets pull nothing (the live stepper with massless planets)', file: 'backdrops/cyclical/live-step.js', from: /const pairs = [^;]*;/, to: 'const pairs = (w) => { w.ax.fill(0, 0, w.n); w.ay.fill(0, 0, w.n); w.az.fill(0, 0, w.n); };' },
  { name: 'the rewind ring never ticked', file: DIVE, from: /\(0, \w+\.rewindTick\)\(state\.rewind, galaxy\.sb, state\.liveS\);/, to: '' },
  { name: 'the ring ticks only once touched', file: DIVE, from: /\(0, (\w+)\.rewindTick\)\(state\.rewind, galaxy\.sb, state\.liveS\);/, to: 'if (galaxy.sb.touched) (0, $1.rewindTick)(state.rewind, galaxy.sb, state.liveS);' },
  { name: '[ < ] ignored', file: DIVE, from: /\(0, \w+\.rewindBack\)\(state\.rewind, galaxy\.sb, \w+\.REWIND_S\);/, to: '' },
  { name: '[ < ] goes back one second, not REWIND_S', file: DIVE, from: /(\(0, \w+\.rewindBack\)\(state\.rewind, galaxy\.sb, )\w+\.REWIND_S\);/, to: '$11);' },
  { name: 'the ring kept from the last dive', file: DIVE, from: /state\.rewind = \(0, (\w+)\.newRewind\)\(\);/, to: 'state.rewind = state.rewind ?? (0, $1.newRewind)();' },
  { name: 'the LIVE reading counts nothing', file: DIVE, from: /value: galaxy\.sb\.free\.length/, to: 'value: 0' },
  // Push 4, AIM (section 12).
  { name: 'AIM: the line never made', file: DIVE, from: /\(0, (\w+)\.stepAimPath\)\(state\.aimPath, galaxy, gv\);/, to: '' },
  { name: 'AIM: the line never drawn', file: DIVE, from: /\(0, (\w+)\.drawAimPath\)\(state\.aimPath, galaxy, pixels, palette, env\.w, env\.h\);/, to: '' },
  { name: "AIM: the line stops at 1500 whatever the galaxy's span", file: AIM, from: /const edge = [^;]+;/, to: 'const edge = 1500;' },
  { name: 'AIM: the throw without THROW', file: AIM, from: /v\[0\] = grab\.vx \* sim_1\.THROW;/, to: 'v[0] = grab.vx;' },
  { name: 'AIM: the substep a whole step, not half', file: AIM, from: 'return step > 0 && Number.isFinite(step) ? step / 2 : 0;', to: 'return step > 0 && Number.isFinite(step) ? step : 0;' },
  { name: 'AIM: STARFIELDPLUS\'s own step, not the live one', file: AIM, from: /sb\.stepper === null \? powers_1\.ownStep : ap\.stepper/g, to: 'powers_1.ownStep' },
  { name: 'AIM: every planet flown', file: AIM, from: 'if (b === body || b.kind !== powers_1.PLANET)', to: 'if (true)' },
  { name: 'AIM: BACKWARDS still has a line', file: AIM, from: /if \(values\.backwards === true\)\s*return 0;/, to: '' },
  { name: 'AIM: RUSH still has a line', file: AIM, from: ' || galaxy.rushing)', to: ')' },
  { name: 'AIM: each frame flies from the real sandbox again, not on from the copy', file: AIM, from: 'r = (0, aim_ahead_1.aimAhead)(ap.aim, ap.aim.sb, galaxy.systems', to: 'r = (0, aim_ahead_1.aimAhead)(ap.aim, ap.view, galaxy.systems' },
  { name: 'AIM: no time allowance (the whole line in one frame)', file: AIM, from: /while \(exports\.AIM_CLOCK\.now\(\) - t0 < exports\.AIM_MS\)/, to: 'while (true)' },
  { name: 'AIM: a new line not shown while it grows', file: AIM, from: /if \(!ap\.whole\)\s*show\(ap, false\);/, to: '' },
  { name: 'AIM: a slow orbit planet still has a line', file: AIM, from: '&& grab.orbit && Math.hypot(v[0], v[1], v[2]) < 3)', to: '&& false)' },
  // Inside it is STARFIELDPLUS.
  { name: 'the galaxy steps twice a frame', file: DIVE, from: /(\w+)\.starfieldplusEngine\.step\(galaxy, gv, env\);(\s*)if \(state\.rung === 'in'\)/, to: "$1.starfieldplusEngine.step(galaxy, gv, env); $1.starfieldplusEngine.step(galaxy, gv, env);$2if (state.rung === 'in')" },
  { name: "a press inside is not STARFIELDPLUS's", file: DIVE, from: /else if \(state\.rung === 'galaxy' && state\.galaxy !== null\)/, to: 'else if (false)' },
  // The thread.
  { name: 'a hover question before the first picture is left hanging', file: WORKER, from: /if \(message\.type === 'probe'\)\s*say\(\{ type: 'probed', id: message\.id, text: null \}\);/, to: '' },
  { name: 'the thread runs the old engine', file: WORKER, from: /cyclical: [^,\n]*omegaEngine/, to: `cyclical: ${NEED}('./cyclical/sim').cyclicalEngine` },
  // Push 5, EDIT (section 13).
  { name: 'EDIT: a press opens no card', file: DIVE, from: 'state.edit = (0, edit_live_1.openEdit)(state.galaxy, x, y, state.edit ?? null);', to: '' },
  { name: 'EDIT: taken without GONE', file: EDIT, from: 'sb.how[k] = powers_1.GONE;', to: '' },
  { name: 'EDIT: RESET leaves it GONE', file: EDIT, from: 'sb.how[live.k] = powers_1.WHOLE;', to: '' },
  { name: 'EDIT: a change not sent to the page', file: EDIT, from: /live\.es = next;\s*live\.version \+= 1;/, to: 'live.es = next;' },
  { name: 'EDIT: a word for another body taken', file: DIVE, from: 'if (word !== null && word.id === live.id)', to: 'if (word !== null)' },
  { name: 'EDIT: an edit\'s mass never reaches its free body', file: EDIT, from: 'f.m = pullOfBody(b);', to: '' },
  // BODY EDITOR F1 and F4 (OMEGA-STRUCTURE's BODY-EDITOR.md, "THE SMALLEST FIX").
  { name: 'BODY EDITOR F1: the camera held on the sun, not the planet the visit was on', file: EDIT, from: /const on = visit !== null[^;]*;/, to: 'const on = `s${k}`;' },
  { name: 'BODY EDITOR F1: FOLLOW does nothing off the rails', file: DIVE, from: /else\s*\(0, \w+\.followLive\)\(live, galaxy\);/, to: '' },
  { name: 'BODY EDITOR F1: FOLLOW not offered off the rails', file: EDIT, from: 'follow: live.k >= 0 }', to: 'follow: !live.taken && live.k >= 0 }' },
  { name: 'BODY EDITOR F1: the held planet gone, the camera left (no fall back to the sun)', file: EDIT, from: /if \(on === null && hold\.id !== /, to: 'if (false && hold.id !== ' },
  { name: 'BODY EDITOR F4: the card not reading mass, size and heat back from the sky', file: EDIT, from: 'm: cardMassOf(f), r: f.r, heat: f.heat, ', to: '' },
  { name: "BODY EDITOR F4: a grown sun's card at its made mass", file: EDIT, from: /orbitTime\)\(galaxy, k\), grow\)/, to: 'orbitTime)(galaxy, k))' },
  // BODY EDITOR B1 (BODY-EDITOR.md, 'LOOK EDITS STAY ON THE RAILS'; section 13c).
  { name: 'BODY EDITOR B1: a look edit takes the system off its rails (B2: so does a re-fit)', file: EDIT, from: 'if (edits !== null) {', to: 'if (false) {' },
  { name: 'BODY EDITOR B1: RESET leaves the look edits', file: EDIT, from: /\(0, \w+\.resetLook\)\(galaxy\.systems, live\.k\);/, to: 'void 0;' },
  { name: 'BODY EDITOR B1: AIR not reaching the sky', file: EDITS, from: 'airs.set(planet, look.air);', to: '' },
  { name: "BODY EDITOR B1: a sun's size set with what it grew by (twice over)", file: EDIT, from: /now\.r \/ \(\(0, (\w+)\.sunRadiusOf\)/, to: 'now.r * ((0, $1.sunRadiusOf)' },
  // BODY EDITOR B2 (BODY-EDITOR.md, 'RAIL RE-FIT'; section 13d).
  { name: 'BODY EDITOR B2: a re-fitted rail not reaching the sky', file: EDITS, from: /target\[f\] = rail\[f\];/, to: 'void 0;' },
  { name: "BODY EDITOR B2: a sun's MASS not reaching the sky", file: EDITS, from: /system\.mass = look\.mass;/, to: 'void 0;' },
  { name: 'BODY EDITOR B2: RESET leaves a rail set after a look edit (made values kept once a thing)', file: EDITS, from: /one\.was\[f\] = record\[f\];/, to: 'void 0;' },
  { name: 'EDIT: a planet as heavy as its card, not its pull', file: EDIT, from: 'const pullOfBody = (b) => (kindOf(b) === powers_1.PLANET ? planetPull(b) : b.m);', to: 'const pullOfBody = (b) => b.m;' },
  { name: 'EDIT: the camera not held', file: DIVE, from: '(0, edit_live_1.holdCamera)(state.edit, galaxy);', to: 'void 0;' },
  { name: 'EDIT: RESET does not visit again', file: DIVE, from: '(0, sim_1.goTo)(galaxy, live.k, galaxyValues(state, values), -1);', to: 'void 0;' },
  // Push 6, SCALE (section 14).
  { name: 'SCENES: the added bodies not put back', file: 'backdrops/cyclical/scene-live.js', from: 'sb.free = list.filter((body) => body !== null);', to: '' },
  { name: 'SCENES: a body loses its speed', file: 'backdrops/cyclical/scene-live.js', from: 'vx: f.vx,', to: 'vx: 0,' },
  { name: 'SCENES: the pushed systems not put back', file: 'backdrops/cyclical/scene-live.js', from: 'for (const row of saved.systems)', to: 'for (const row of [])' },
  { name: 'SCENES: its own time not put back', file: 'backdrops/cyclical/scene-live.js', from: 'galaxy.t = saved.t;', to: '' },
  { name: 'SCENES: the moving systems forgotten', file: 'backdrops/cyclical/scene-live.js', from: /sb\.moving = saved[^;]*;/, to: '' },
  { name: 'SCENES: a kind out of range let in', file: 'backdrops/cyclical/scene-live.js', from: /!whole\(b\.kind, 0, [^)]*\)/, to: 'false' },
  { name: 'SCENES: the zoom of the visit forgotten', file: DIVE, from: 'zoom: visit.zoom, shown: visit.zoom', to: '' },
  { name: 'SCENES: every step answers', file: DIVE, from: 'state.sceneDue = false;', to: '' },
  { name: 'SCENES: the seed not checked', file: DIVE, from: /if \(typeof seed !== 'number'[^)]*\)[^)]*\)/, to: "if (saved === null)" },
  { name: 'SCENES: any dot taken as the scene\'s own', file: DIVE, from: /=== seed \? saved\.dot : -1/, to: '>= -1 || true ? saved.dot : -1' },
  { name: 'SCENES: the camera not held on the edited sun', file: DIVE, from: 'state.held = { on, hold: saved.hold };', to: '' },
  { name: 'SCENES: the held camera never let go', file: DIVE, from: /\(0, [\w$]+\.glideBack\)\(state\.galaxy\)/, to: 'void 0' },
  { name: 'SCENES: the web scene stays in the galaxy', file: DIVE, from: "state.rung = 'cosmos';\n    state.fade = 0;\n    const seed", to: 'state.fade = 0;\n    const seed' },
  { name: 'TERRAIN: the galaxies without their grounds', file: DIVE, from: 'skySound: true, terrain: true', to: 'skySound: true' },
  { name: 'SCALE: an empty galaxy raises the room', file: DIVE, from: '{ bodies, dots:', to: '{ bodies: cap.room, dots:' },
  { name: 'SCALE: the room never grows', file: DIVE, from: 'cap.room = rooms.bodies;', to: '' },
  { name: 'SCALE: the wait between frames counted as work', file: DIVE, from: /const from = state\.workFrom \?\? -1;\s*state\.workFrom = -1;/, to: 'const from = state.workFrom ?? -1; state.workFrom = sim_2.CYCLICAL_CLOCK.perf();' },
  { name: 'SCALE: the room not given to the galaxy', file: DIVE, from: 'sb.mostFree = Math.max(cap.room, bodies);', to: '' },
  { name: 'SCALE: the room coming down takes bodies', file: DIVE, from: 'sb.mostFree = Math.max(cap.room, bodies);', to: 'sb.mostFree = cap.room;' },
  { name: 'SCALE: the room starts again at each dive', file: DIVE, from: 'state.liveS = 0;', to: 'state.liveS = 0; state.cap = null;' },
  // GALAXY-VIEW V1 to V3 (grains, portrait, veil tail).
  { name: 'GALAXY-VIEW: the grains from Math.random', file: 'backdrops/cyclical/grains.js', from: 'const random = (0, universe_1.seeded)((seed ^ 0x6b43a9b5) >>> 0);', to: 'const random = Math.random;' },
  { name: 'GALAXY-VIEW: the arms scattered wide (arm scatter 1.0)', file: 'backdrops/cyclical/grains.js', from: ': normal() * 0.1)', to: ': normal() * 1.0)' },
  { name: 'GALAXY-VIEW: the grains dealt in blocks, not evenly (the shuffle removed)', file: 'backdrops/cyclical/grains.js', from: 'const u = frac(i * PHI + 0.31);', to: 'const u = i / n;' },
  { name: 'GALAXY-VIEW: the portrait without its tilt', file: STRUCT, from: 'endTilt: (0, universe_1.seeded)((seed ^ 0x7a3c19d5) >>> 0)() * Math.PI', to: 'endTilt: 0' },
  { name: 'GALAXY-VIEW: the portrait\'s end cells doubled', file: STRUCT, from: 'endCells: end.cells', to: 'endCells: end.cells * 2' },
  { name: 'SPEED: the whole galaxy, arrived, with its gas drawn five times over once nothing is visited', speed: true, file: 'backdrops/starfieldplus/sim.js', from: /const gassed = (\{[^\n]*\});/, to: 'const gassed = $1; if (state.visit === null) for (let n = 0; n < 4; n += 1) (0, draw_gas_1.drawGas)(ready);' }, // (Speed held: only when asked for by name, on a worker alone.)
  // THE DRAG.
  { name: "DRAG: the web moves only on the cosmos's own steps", file: DIVE, from: /else if \(state\.rung === 'cosmos'\)\s*\(0, \w+\.dragCyclical\)\(state\.cosmos, env\);/, to: '' },
  { name: 'DRAG: a press held through a dive drags the web', file: DIVE, from: "state.rung === 'cosmos' ? env : { ...env, pointer: null }", to: 'env' },
  { name: 'DRAG: galaxies made ahead while held', file: DIVE, from: /if \(p\.down \|\| state\.cosmos\.root\.glide !== null\)\s*return;/, to: '' },
  { name: 'GALAXY-VIEW: the grains near the heart kept', file: 'backdrops/cyclical/grains.js', from: 'if (d < clear || d > radius)', to: 'if (d > radius)' },
];

const has = (text, from) => (typeof from === 'string' ? text.includes(from) : from.test(text));
const swap = (text, from, to) => (typeof from === 'string' ? text.replace(from, () => to) : text.replace(from, to));
let bad = 0;
let ran = 0;
// The speed claim is left out (CYCLICAL_SPEED=off): a busy machine's slow frame must not count as a plant caught.
// MUTATE_ONLY: run only the plants whose name holds it (the clean run still follows).
const ONLY = process.env.MUTATE_ONLY ?? (process.argv[2]?.startsWith('--') ? undefined : process.argv[2]);
// (several, split by `|`).
for (const plant of PLANTS.filter((p) => p.speed !== true || ONLY !== undefined).filter((p) => ONLY === undefined || ONLY.split('|').some((o) => p.name.includes(o))).filter((_, i) => PART === null || i % PART[1] === PART[0] - 1)) {
  ran += 1;
  const file = path.join(OUT, plant.file);
  const original = fs.readFileSync(file, 'utf8');
  if (!has(original, plant.from)) {
    console.log(`MISSING ${plant.name}: not in the compile of ${plant.file}`);
    bad += 1;
    continue;
  }
  try {
    fs.writeFileSync(file, swap(original, plant.from, plant.to));
    const t0 = Date.now();
    const run = spawnSync(process.execPath, [plant.rolls === true ? ROLLS : CHECK], { encoding: 'utf8', timeout: 6 * 60_000, env: { ...process.env, CYCLICAL_SPEED: plant.speed === true ? 'arrived' : 'off', CYCLICAL_DIVE_OUT: OUT, OMEGA_ROLLS_OUT: OUT, OMEGA_ROLLS_SEEDS: '1' } });
    const secs = ((Date.now() - t0) / 1000).toFixed(0);
    if (run.error !== undefined || run.signal !== null) {
      bad += 1;
      console.log(`TIMED OUT  ${plant.name} (${secs} s)`);
      continue;
    }
    const why = /AssertionError[^:]*: ([^\n]*)/.exec(run.stderr)?.[1] ?? /[^\n]*(?:FAIL|\bbroke)[^\n]*/i.exec(run.stdout)?.[0] ?? run.stderr.split('\n').find((l) => l.trim()) ?? '';
    if (run.status === 0) bad += 1;
    console.log(`${run.status === 0 ? 'STILL GREEN' : 'red'}  ${plant.name} (${secs} s): ${why.slice(0, 160)}`);
  } finally {
    fs.writeFileSync(file, original);
  }
}
const clean = spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, CYCLICAL_SPEED: PLANTS.some((p) => p.speed === true && ONLY !== undefined && ONLY.split('|').some((o) => p.name.includes(o))) ? 'arrived' : 'off', CYCLICAL_DIVE_OUT: OUT } });
if (clean.status !== 0) {
  bad += 1;
  console.log(`the unplanted compile fails: ${clean.stderr.slice(0, 300)}`);
}
console.log(bad === 0 ? `mutate-dive: every plant run (${ran}, of ${PLANTS.length}) turned the check red; unplanted it is green` : `mutate-dive: ${bad} plant(s) not caught`);
process.exit(bad === 0 ? 0 : 1);

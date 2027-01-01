// Round eight's ground steps down for a slow machine (terrain/globe.ts `crispStep` and `near`, terrain/finish.ts R8.step, starfieldplus/skydial.ts
// GROUND_GOVERN and stepGovernor, starfieldplus/sim.ts passing the step in and `near` back; coordinator-1218, 2026-12-19, after Luke's D17 "Switch it on":
// round eight costs about 3 ms a frame more at the closest views, and Luke's limit for a weak laptop is at most 4 ms more). Files it reads and plants on
// (named in full so checks:changed picks it up when one changes): app/lib/backdrops/starfieldplus/terrain/globe.ts, finish.ts, planet.ts,
// app/lib/backdrops/starfieldplus/skydial.ts, sim.ts.
// What the step does, said plainly: round eight draws rock, snow and all land a cell at a time from 0.045 radii up (today's from 0.0095): that is
// where its extra time goes (profile: crispBlock). Step 1 draws that way only from today's 0.0095 (saves about 2.5 ms at range 1.01 on the gaming PC),
// step 2 not at all (about 3 ms). It is draw only: nothing is baked again. The sky's governor moves the step, on its own thresholds (22 ms a frame
// for 0.4 s while the camera is in the wide band: one step down; under 15 ms for 4 s: one back up). Why 22 and not the 60 a second frame, 17: on the gaming PC at
// 1920x1080 with round eight on the whole picture takes 16 to 19 ms over the ground (measured in the real page, took 17.5 / 18.2 / 19.0 ms), so a trigger at 17
// stepped the PC's own ground down; at 22 it does not, and a machine reaches 22 before round eight has cost it 4 ms more (3.1 ms x its slowness, 1.2x at 22).
//   AIMED    each plant's target text is still in its file
//   SHIPPED  R8.step ships true
//   STEP     round eight on, temperate world, range 1.01 and valley 1.004 views: step 1 draws another frame than step 0, step 2 another than step 1
//            (the cells drawn a pixel at a time are gone), and the step changes nothing baked: a redraw at another step asks for and bakes no tile
//   INKS     a stepped ground takes detail (cracks, finer edges), never the material or its ink (coordinator-1218, 2026-12-19: the stepped snow went lime and the shore
//            green, because the hue rule's hued half was used where the cells' own colours were left out): at fixed spots, block by block (20 x 20 pixels), the mean
//            colour's chromaticity at step 1 and 2 stays within 0.012 on average of step 0's (a lime snow was 0.02 to 0.04 off, a block 0.18), no block over 0.08
//   OFF      with R8.step off, or on a world without round eight, no step changes the frame (the three steps draw the same)
//   NEAR     DrawStats.near is true in the wide band (range 1.01, round eight on) and false far above it (away 1.1) and with round eight off
//   GOVERN   the governor arithmetic: held at 25 ms near, the ground goes 1 after 0.6 s, 2 after 1.2 s, no further; held at 20 ms near (under 22) it does not move,
//            nor at 25 ms NOT near; held at 18 ms (between 15 and 22) it does not move either way; held at 12 ms near, from 2 it goes back 1 after 4 s and 0 after
//            another 4 s
//   LEAVES   every world begins whole: from step 2, out of the band for half a second (a hop over its edge) it stays 2, for 1.2 s it is 0, however slow the pictures
//            there; near again at 25 ms it goes 1 after 0.6 s as ever
//   MACHINE  machines 0.9x to 3x as slow as the gaming PC (round eight's range 1.01 frame 7 ms of the rest of the sky and 11.1 / 8.6 / 8.2 ms of the
//            ground at step 0 / 1 / 2, noise of 1.2 ms), 120 s at 60 a second: a machine that fits 22 ms never steps; every machine ends within 4 ms of what the
//            ground fully stepped down (round eight off's own cost) costs (Luke's limit), the step changes at most 3 times (no flapping); and after a heavy
//            stretch the ground comes back all the way
//   SHARE    slow because of something else, the ground is a small part of the picture and does not step: held at 25 ms near with the ground's own draw at 5 ms (20%)
//            it stays at 0 for 10 s, at 12 ms (48%) it goes 1 at 0.6 s (the share is 0.4; coordinator-1218, 2026-12-19: tonight's builds on SERVER, not the ground, made it slow)
//   WIRED    sim.ts passes the governor's step into the terrain's view and the terrain's `near` back into the governor (a text pin: sim.ts needs the whole
//            page to run; the behaviour is the claims above)
// The files that are not this lane's, skydial.ts and sim.ts, are read here from copies with the lines of this change put in, until those lines are in
// the real files (the check says which it read).
// Run: npm run checks -- --names check-terrain-r8-step.cjs   (or: node Temp/check-terrain-r8-step.cjs; R8STEP_MEASURE=1 prints and fails nothing;
// --plants runs every plant and saves what each turned red to Temp/r8step-plants.txt)
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const SF = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'starfieldplus');
const TERRAIN = path.join(SF, 'terrain');
const OS = require('./omega-sim.cjs');
const dir = { 'globe.ts': TERRAIN, 'finish.ts': TERRAIN, 'skydial.ts': SF };
const textOf = (file) => fs.readFileSync(path.join(dir[file], file), 'utf8').replace(/\r\n/g, '\n');

/** The lines of this change in the two files that belong to another lane: [file, landed marker, from, to]. */
const FENCED = [
  ['skydial.ts', 'GROUND_GOVERN', "export type Governor = { took: number; slowFor: number; quickFor: number; level: number };\nexport const newGovernor = (): Governor => ({ took: 0, slowFor: 0, quickFor: 0, level: 0 });",
    "export type Governor = { took: number; slowFor: number; quickFor: number; level: number; ground: number; groundSlowFor: number; groundQuickFor: number };\nexport const newGovernor = (): Governor => ({ took: 0, slowFor: 0, quickFor: 0, level: 0, ground: 0, groundSlowFor: 0, groundQuickFor: 0 });"],
  ['skydial.ts', 'GROUND_GOVERN', "export const GOVERN = { slow: 22, quick: 15, shedAfter: 0.4, backAfter: 4, most: 5, smooth: 0.15 } as const;",
    "export const GOVERN = { slow: 22, quick: 15, shedAfter: 0.4, backAfter: 4, most: 5, smooth: 0.15 } as const;\n\n/**\n * ROUND EIGHT's ground steps down on its own counters, in this same governor and at its thresholds (22 ms, 15 ms: measured on the gaming PC at 1920x1080 with round\n * eight on, the whole picture takes 16 to 19 ms over the ground, so a lower trigger would take the PC's own ground away): over `slow` for `shedAfter` seconds while the\n * camera is in the wide cell-by-cell band, the ground goes one step (0 as judged, 1 today's narrow band, 2 none; most 2); under `quick` for `backAfter` seconds, one step\n * back (the climb costs about 3 ms, so it ends well under `slow`). The sky's own levels move on the same time, separately.\n */\nexport const GROUND_GOVERN = { slow: GOVERN.slow, quick: GOVERN.quick, most: 2 } as const;"],
  ['skydial.ts', 'GROUND_GOVERN', " * `slow` for `shedAfter` seconds, and down one when it has been under `quick` for `backAfter` (slower than it sheds). Returns the level.\n */\nexport function stepGovernor(g: Governor, ms: number, dt: number): number {\n  g.took += (Math.min(ms, 4 * GOVERN.slow) - g.took) * (g.took === 0 ? 0.5 : GOVERN.smooth);\n",
    " * `slow` for `shedAfter` seconds, and down one when it has been under `quick` for `backAfter` (slower than it sheds). Returns the level.\n * `near`: the terrain's camera is in round eight's wide band this picture (DrawStats.near); the ground's step moves only then.\n */\nexport function stepGovernor(g: Governor, ms: number, dt: number, near = false): number {\n  g.took += (Math.min(ms, 4 * GOVERN.slow) - g.took) * (g.took === 0 ? 0.5 : GOVERN.smooth);\n  if (near) {\n    if (g.took > GROUND_GOVERN.slow) {\n      g.groundSlowFor += dt;\n      g.groundQuickFor = 0;\n      if (g.groundSlowFor >= GOVERN.shedAfter && g.ground < GROUND_GOVERN.most) {\n        g.ground += 1;\n        g.groundSlowFor = 0;\n      }\n    } else if (g.took < GROUND_GOVERN.quick) {\n      g.groundQuickFor += dt;\n      g.groundSlowFor = 0;\n      if (g.groundQuickFor >= GOVERN.backAfter && g.ground > 0) {\n        g.ground -= 1;\n        g.groundQuickFor = 0;\n      }\n    } else {\n      g.groundSlowFor = 0;\n      g.groundQuickFor = 0;\n    }\n  }\n"],
];

/** Every plant: what it breaks, the file and the text it plants on, what it puts there, and the claim that must turn red. */
const PLANTS = [
  { n: 1, red: 'STEP', file: 'globe.ts', what: 'the step is never read', from: 'const step = eight && R8.step ? v.crispStep ?? 0 : 0;', to: 'const step = 0;' },
  { n: 2, red: 'STEP', file: 'globe.ts', what: 'step 2 still draws the cell-by-cell band', from: 'const ct = step >= 2 ? 0 : (from', to: 'const ct = (from' },
  { n: 3, red: 'STEP', file: 'globe.ts', what: 'step 1 is as wide as step 0', from: 'const wide = eight && step === 0;', to: 'const wide = eight;' },
  { n: 4, red: 'NEAR', file: 'globe.ts', what: 'the terrain never says it is near', from: 'nearBand = eight && h0 < CRISP_FROM_EIGHT;', to: 'nearBand = false;' },
  { n: 5, red: 'OFF', file: 'globe.ts', what: 'the step is read with R8.step off', from: 'const step = eight && R8.step ?', to: 'const step = eight ?' },
  { n: 6, red: 'SHIPPED', file: 'finish.ts', what: 'the switch ships off', from: 'step: true }', to: 'step: false }' },
  { n: 7, red: 'GOVERN', file: 'skydial.ts', what: 'the ground steps down at 17 ms (the PC at 1080p takes 16 to 19)', from: 'if (g.took > GROUND_GOVERN.slow && groundIsIt) {', to: 'if (g.took > 17 && groundIsIt) {' },
  { n: 8, red: 'MACHINE', file: 'skydial.ts', what: 'the ground climbs back at 21 ms (flaps)', from: '} else if (g.took < GROUND_GOVERN.quick) {', to: '} else if (g.took < 21) {' },
  { n: 9, red: 'GOVERN', file: 'skydial.ts', what: 'the ground moves even when the camera is not near', from: 'if (near) {', to: 'if (true) {' },
  { n: 10, red: 'GOVERN', file: 'skydial.ts', what: 'the ground can go past step 2', from: 'g.ground < GROUND_GOVERN.most', to: 'g.ground < 9' },
  { n: 11, red: 'WIRED', file: 'sim.ts', what: 'the page does not pass the step in', from: 'crispStep: state.gov.ground,', to: '' },
  { n: 12, red: 'WIRED', file: 'sim.ts', what: 'the page does not tell the governor the terrain is near', from: '1 / 60, groundNear, groundMs);', to: '1 / 60);' },
  { n: 15, red: 'SHARE', file: 'skydial.ts', what: 'the ground steps down however little of the picture it is', from: 'const groundIsIt = groundMs < 0 || g.groundTook >= GROUND_GOVERN.share * g.took;', to: 'const groundIsIt = true;' },
  { n: 16, red: 'WIRED', file: 'sim.ts', what: 'the page does not tell the governor how long the ground alone took', from: '1 / 60, groundNear, groundMs);', to: '1 / 60, groundNear);' },
  { n: 14, red: 'INKS', file: 'globe.ts', what: 'a stepped ground takes the hue rule\'s hued inks (snow goes lime, shore green)', from: 'plainInk = !read && nearBand && step >= 1 && crisp === 0;', to: 'plainInk = false;' },
  { n: 18, red: 'LEAVES', file: 'skydial.ts', what: 'the brake stays on from world to world', from: 'if (g.groundAway >= GROUND_GOVERN.leaves) {', to: 'if (false) {' },
  { n: 19, red: 'LEAVES', file: 'skydial.ts', what: 'let go at once: to and fro at the edge of the band', from: 'if (g.groundAway >= GROUND_GOVERN.leaves) {', to: 'if (true) {' },
  { n: 13, red: 'GOVERN', file: 'skydial.ts', what: 'the ground never climbs back', from: 'if (g.groundQuickFor >= GOVERN.backAfter && g.ground > 0) {', to: 'if (false) {' },
];
const PLANT = Number(process.env.R8STEP_PLANT ?? 0);
if (process.argv.includes('--plants')) {
  let out = '';
  let bad = 0;
  for (const p of PLANTS) {
    const r = spawnSync(process.execPath, [__filename], { encoding: 'utf8', env: { ...process.env, R8STEP_PLANT: String(p.n) } });
    const lines = (r.stdout || '').split('\n').filter((l) => /^FAIL|claim\(s\) failed|all claims held|Error/.test(l));
    const red = lines.some((l) => l.startsWith('FAIL ' + p.red));
    if (!red) bad += 1;
    out += `PLANT ${p.n} (${p.what}): ${red ? 'red as wanted (' + p.red + ')' : 'NOT RED: ' + p.red + ' held'}\n${lines.map((l) => '    ' + l.slice(0, 260)).join('\n')}\n`;
  }
  fs.writeFileSync(path.join(__dirname, 'r8step-plants.txt'), out);
  console.log(out);
  console.log(bad === 0 ? 'check-terrain-r8-step --plants: every plant turned its claim red' : `${bad} plant(s) did not turn their claim red`);
  process.exit(bad === 0 ? 0 : 1);
}

// (A plant for sim.ts goes in the piece cut from it that holds the line: Temp/omega-sim.cjs.)
for (const p of PLANTS) if (p.file === 'sim.ts') { p.file = path.basename(OS.pieceWith(SF, p.from)); dir[p.file] = SF; }
// The text each file is read as: the real one; the fenced two with this change's lines put in while they are not in yet; a plant on top.
const planted = PLANTS.find((p) => p.n === PLANT);
const overrides = {};
const copyOf = {};
const read = {};
for (const file of Object.keys(dir)) {
  let text = textOf(file);
  read[file] = 'the real file';
  const fences = FENCED.filter((f) => f[0] === file);
  if (fences.length > 0 && !text.includes(fences[0][1])) {
    for (const [, , from, to] of fences) {
      if (!text.includes(from)) throw new Error(`${file}: the text to put this change on is gone: ${from.slice(0, 60)}`);
      text = text.replace(from, to);
    }
    read[file] = 'a copy with this change put in (not in the real file yet)';
  }
  if (planted && planted.file === file) {
    if (!text.includes(planted.from)) throw new Error(`plant ${PLANT}: the text to plant on is gone: ${planted.from.slice(0, 60)}`);
    text = text.replace(planted.from, planted.to);
    read[file] += ', planted';
  }
  if (read[file] !== 'the real file') {
    const f = path.join(os.tmpdir(), `r8step-${PLANT}-${file}`);
    fs.writeFileSync(f, text);
    copyOf[file] = f;
    overrides[path.relative(TERRAIN, path.join(dir[file], file)).replace(/\\/g, '/')] = f;
  }
}
if (Object.keys(overrides).length > 0) process.env.SRC_OVERRIDES = JSON.stringify(overrides);

const D = require('./terrain-bake2/drive.cjs');
const { T, W, H, palette } = D;
// (Round eight's ground as it was before TERRAIN READABLE: INKS holds it to its own colours, block by block. The stepped ground of the look since is
// held by check-terrain-readable's KEEPS.)
D.FIN.READ.on = false;
const MEASURE = process.env.R8STEP_MEASURE === '1' || process.argv.includes('--measure');
let failed = 0;
const claim = (name, ok, text) => {
  console.log(`${ok || MEASURE ? 'ok  ' : 'FAIL'} ${name.padEnd(7)} ${text}`);
  if (!ok && !MEASURE) failed += 1;
};
console.log(`info    read: ${Object.entries(read).map(([file, how]) => `${file} ${how}`).join('; ')}`);

// ------------------------------------------------------------------------------------------------- AIMED
for (const p of PLANTS) {
  const text = textOf(p.file);
  const fenced = FENCED.some((f) => f[0] === p.file && !text.includes(f[1]));
  const have = fenced ? FENCED.filter((f) => f[0] === p.file).reduce((t, f) => t.replace(f[2], f[3]), text) : text;
  if (!have.includes(p.from)) claim('AIMED', false, `plant ${p.n}: the text to plant on is gone (${p.from.slice(0, 50)})`);
}
claim('AIMED', true, `${PLANTS.length} plants, each target text in its file`);

// ------------------------------------------------------------------------------------------------- SHIPPED
claim('SHIPPED', D.FIN.R8.step === true, `R8.step ships ${D.FIN.R8.step}`);

// ------------------------------------------------------------------------------------------------- STEP, OFF, NEAR
const FOV = 0.5;
const IDENTITY = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const CALM = { rows: 16, cols: 32, sunAt: 0, cloud: new Float32Array(512), storm: new Float32Array(512) };
const TINTS = { temperate: 'light-blue' };
function basisAt(g, n, away) {
  const nl = Math.hypot(...n);
  const q = g.map((v, i) => v - (n[i] / nl) * 2 * (away - 1));
  const ql = Math.hypot(...q);
  const cam = T.makeCamera(q[0] / ql, q[1] / ql, q[2] / ql, n[0] / nl, n[1] / nl, n[2] / nl, away, 0.00005);
  cam.user = 0;
  for (let f = 0; f < 240; f += 1) T.cameraStep(cam, 1 / 60, FOV);
  cam.user = 0;
  return T.cameraBasis(cam, { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, dx: 0, dy: 0, dz: 0, fx: 0, fy: 0, fz: 0 });
}
/** A world seen from a view, baked all the way, then drawn at each step: [{px, stats}] and what the step-change draws asked of the bakers. */
function steps(w, spot, away) {
  const S = D.SPOTS[spot];
  const basis = basisAt(S.p, S.heading, away);
  const [a, b, c] = [-0.9, -0.3, 0.3];
  const l = [a * basis.rx + b * basis.dx + c * basis.fx, a * basis.ry + b * basis.dy + c * basis.fy, a * basis.rz + b * basis.dz + c * basis.fz];
  const ll = Math.hypot(...l);
  const ts = Object.assign(T.makeTerrainState(), { riversAtOnce: true });
  const px = new Uint32Array(W * H);
  const v = (crispStep) => ({ cx: W / 2, cy: H / 2, r: H / 2, away: Infinity, lx: l[0] / ll, ly: l[1] / ll, lz: l[2] / ll, spin: 0.9, tilt: 0.2, colour: palette[TINTS[w.kind] ?? 'light-blue'], sun: palette.flavine, airHeight: 0.04, palette, clock: 100, fovHalf: FOV, camera: basis, bakeMs: 1e6, weather: CALM, frame: IDENTITY, ...(crispStep === undefined ? {} : { crispStep }) });
  for (let k = 0; k < 400; k += 1) {
    const s = T.terrainDraw(ts, w, px, W, H, v(0));
    if (s.wanted === 0 && s.baked === 0) break;
  }
  const out = [];
  for (const step of [0, 1, 2]) {
    px.fill(0);
    const stats = T.terrainDraw(ts, w, px, W, H, v(step));
    out.push({ frame: D.sha(px), stats, px: Uint32Array.from(px) });
  }
  return out;
}
D.TL.bakeHand.start = null;
const w = D.worldsOf(['temperate'], 1, true)[0];
// (Today's band reaches only to 0.0095 radii, so at range 1.01 step 1 and step 2 draw alike, and at valley 1.004, inside both bands, step 0 and step 1 do: each view claims
// what must differ there, and range 1.008 sits between and has all three differ.)
for (const [spot, away, differ] of [['range', 1.008, [[0, 1], [1, 2], [0, 2]]], ['range', 1.01, [[0, 1], [0, 2]]], ['valley', 1.004, [[0, 2], [1, 2]]]]) {
  const r = steps(w, spot, away);
  const quiet = r.every((x) => x.stats.baked === 0 && x.stats.wanted === 0);
  const ok = differ.every(([i, j]) => r[i].frame !== r[j].frame);
  claim('STEP', ok && quiet, `${spot} ${away}: step 0 / 1 / 2 frames ${r.map((x) => x.frame.slice(0, 6)).join(' / ')} (differ: ${differ.map(([i, j]) => i + 'v' + j).join(', ')}), ${quiet ? 'nothing baked or asked for after the step changed' : 'a step change asked for or baked tiles'}`);
}
// INKS: block means of the chromaticity (r, g over r + g + b), step 0 against steps 1 and 2.
const BLOCK = 20;
const blocksOf = (px) => {
  const o = [];
  for (let by = 0; by + BLOCK <= H; by += BLOCK) for (let bx = 0; bx + BLOCK <= W; bx += BLOCK) {
    let r = 0, g = 0, b = 0;
    for (let y = by; y < by + BLOCK; y += 1) for (let x = bx; x < bx + BLOCK; x += 1) { const p = px[y * W + x]; r += p & 255; g += (p >>> 8) & 255; b += (p >>> 16) & 255; }
    const t = r + g + b || 1;
    o.push([r / t, g / t]);
  }
  return o;
};
for (const [spot, away] of [['range', 1.008], ['range', 1.01], ['valley', 1.004], ['valley', 1.01]]) {
  const r = steps(w, spot, away);
  const base = blocksOf(r[0].px);
  const say = [];
  let ok = true;
  for (const st of [1, 2]) {
    const b = blocksOf(r[st].px);
    let sum = 0, worst = 0;
    for (let i = 0; i < base.length; i += 1) { const d = Math.hypot(base[i][0] - b[i][0], base[i][1] - b[i][1]); sum += d; if (d > worst) worst = d; }
    const mean = sum / base.length;
    if (mean > 0.012 || worst > 0.08) ok = false;
    say.push(`step ${st}: mean ${mean.toFixed(4)}, worst block ${worst.toFixed(3)}`);
  }
  claim('INKS', ok, `${spot} ${away}: the colours' chromaticity against step 0, ${say.join('; ')}`);
}
{
  const r = steps(w, 'range', 1.01);
  claim('NEAR', r.every((x) => x.stats.near === true), `range 1.01, round eight on: near ${r.map((x) => x.stats.near).join(' / ')}`);
  const far = steps(w, 'range', 1.1);
  claim('NEAR', far.every((x) => x.stats.near === false), `away 1.1: near ${far.map((x) => x.stats.near).join(' / ')}`);
}
{
  D.FIN.R8.step = false;
  const r = steps(w, 'range', 1.01);
  claim('OFF', r[0].frame === r[1].frame && r[1].frame === r[2].frame, `R8.step off: the three steps draw ${r.map((x) => x.frame.slice(0, 6)).join(' / ')}`);
  D.FIN.R8.step = true;
  const old = D.worldsOf(['temperate'], 1, false)[0];
  const o = steps(old, 'range', 1.01);
  claim('OFF', o[0].frame === o[1].frame && o[1].frame === o[2].frame && o.every((x) => x.stats.near === false), `a world without round eight: the three steps draw ${o.map((x) => x.frame.slice(0, 6)).join(' / ')}, near ${o.map((x) => x.stats.near).join(' / ')}`);
}

// ------------------------------------------------------------------------------------------------- GOVERN, MACHINE
const SD = D.load(path.join(SF, 'skydial.ts'));
const hold = (g, ms, seconds, near, groundMs) => {
  for (let k = 0; k < Math.round(seconds * 60); k += 1) SD.stepGovernor(g, ms, 1 / 60, near, groundMs);
};
{
  const g = SD.newGovernor();
  hold(g, 25, 0.6, true);
  const first = g.ground;
  hold(g, 25, 0.6, true);
  const second = g.ground;
  hold(g, 25, 6, true);
  claim('GOVERN', first === 1 && second === 2 && g.ground === 2, `25 ms near: ground ${first} at 0.6 s, ${second} at 1.2 s, ${g.ground} at 7 s`);
  const u = SD.newGovernor();
  hold(u, 20, 10, true);
  claim('GOVERN', u.ground === 0, `20 ms near, 10 s (under 22): ground ${u.ground}`);
  const n = SD.newGovernor();
  hold(n, 25, 10, false);
  claim('GOVERN', n.ground === 0, `25 ms, camera not near, 10 s: ground ${n.ground}`);
  const m = SD.newGovernor();
  m.ground = 2;
  hold(m, 18, 20, true);
  const mid = m.ground;
  const k = SD.newGovernor();
  hold(k, 18, 20, true);
  claim('GOVERN', mid === 2 && k.ground === 0, `18 ms near for 20 s: from 2 it stays ${mid}, from 0 it stays ${k.ground}`);
  // SHARE: slow because of something else (a build beside it, the sky), the ground is a small part of the picture and gains nothing from a plainer look.
  const o5 = SD.newGovernor();
  hold(o5, 25, 10, true, 5);
  const o12 = SD.newGovernor();
  hold(o12, 25, 0.6, true, 12);
  claim('SHARE', o5.ground === 0 && o12.ground === 1, `25 ms near, the ground's own draw 5 ms (20%): step ${o5.ground} after 10 s; 12 ms (48%): step ${o12.ground} after 0.6 s`);
  const b = SD.newGovernor();
  b.ground = 2;
  hold(b, 12, 3, true);
  const early = b.ground;
  hold(b, 12, 2, true);
  const one = b.ground;
  hold(b, 12, 5, true);
  claim('GOVERN', early === 2 && one === 1 && b.ground === 0, `12 ms near from 2: ${early} at 3 s, ${one} at 5 s, ${b.ground} at 10 s`);
  // LEAVES: out of the band, quick or slow, it is let go: the next world begins whole.
  for (const ms of [12, 25]) {
    const l = SD.newGovernor();
    hold(l, 25, 2, true);
    const on = l.ground;
    hold(l, ms, 0.5, false);
    const hop = l.ground;
    hold(l, 25, 0.1, true);
    hold(l, ms, 0.7, false);
    const hops = l.ground;
    hold(l, ms, 0.5, false);
    const gone = l.ground;
    hold(l, 25, 0.6, true);
    claim('LEAVES', on === 2 && hop === 2 && hops === 2 && gone === 0 && l.ground === 1, `from ${on}, out of the band at ${ms} ms: ${hop} after 0.5 s, ${hops} after a second hop of 0.7 s, ${gone} at 1.2 s; near again at 25 ms ${l.ground} after 0.6 s`);
  }
}
{
  const COST = [11.1, 8.6, 8.2];
  const REST = 7;
  let seed = 12345;
  const noise = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff - 0.5) * 2.4;
  for (const s of [0.9, 1.1, 1.15, 1.3, 1.6, 2, 3]) {
    const g = SD.newGovernor();
    let changes = 0;
    let last = 0;
    const tail = [];
    for (let f = 0; f < 120 * 60; f += 1) {
      const ms = s * (REST + COST[g.ground]) + noise();
      SD.stepGovernor(g, ms, 1 / 60, true, s * COST[g.ground]);
      if (g.ground !== last) {
        changes += 1;
        last = g.ground;
      }
      if (f >= 90 * 60) tail.push(ms);
    }
    const mean = tail.reduce((a, x) => a + x, 0) / tail.length;
    const floor = s * (REST + COST[2]);
    const fits = s * (REST + COST[0]) <= 22;
    const ok = (fits ? g.ground === 0 && changes === 0 : true) && mean - floor <= 4 && changes <= 3;
    claim('MACHINE', ok, `${s}x as slow: ${fits ? 'fits 22 ms, never steps; ' : ''}ends at step ${g.ground}, ${mean.toFixed(1)} ms against ${floor.toFixed(1)} ms fully stepped down (+${(mean - floor).toFixed(1)}); ${changes} change(s)`);
  }

  {
    // A heavy stretch then a light one (the camera leaves the dear view): the ground steps down, then comes back all the way.
    const g = SD.newGovernor();
    let peak = 0;
    for (let f = 0; f < 100 * 60; f += 1) {
      const s = f < 40 * 60 ? 2 : 0.9;
      SD.stepGovernor(g, s * (REST + COST[g.ground]) + noise(), 1 / 60, true, s * COST[g.ground]);
      peak = Math.max(peak, g.ground);
    }
    claim('MACHINE', peak === 2 && g.ground === 0, `2x as slow for 40 s then 0.9x for 60 s: the ground went down to step ${peak} and is back at ${g.ground}`);
  }
}

// ------------------------------------------------------------------------------------------------- WIRED
{
  const text = OS.pieces(SF).map((f) => fs.readFileSync(copyOf[path.basename(f)] ?? f, 'utf8')).join('\n');
  claim('WIRED', text.includes('crispStep: state.gov.ground,') && text.includes('if (groundDrawn.near) groundNear = true;') && text.includes('1 / 60, groundNear, groundMs);') && text.includes('groundMs = (groundMs < 0 ? 0 : groundMs) + (CARE.now() - groundFrom);'), 'sim.ts passes state.gov.ground in, and groundNear and the ground draw\'s own milliseconds back into stepGovernor');
}
if (failed > 0) {
  console.log(`${failed} claim(s) failed`);
  process.exit(1);
}
console.log('check-terrain-r8-step: all claims held');

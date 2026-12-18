// GL6b's plants: each breaks one part of the spread in a copy of app/lib; check-cyclical-spread must go red on every one.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
const PLANTS = {
  'marks-off-the-drawing (dotAt without k)': ['backdrops/cyclical/sim.ts', ' * dotZoom(state, i, cam) * spreadOf(state);', ' * dotZoom(state, i, cam);'],
  'a jump at THE TURN (BACK from 2.9)': ['backdrops/cyclical/cosmology.ts', 'return Math.round(widthAt(f) * SPREAD.step) / SPREAD.step;', 'return Math.round((f >= WIDTH.turn ? Math.min(2.9, widthAt(f)) : widthAt(f)) * SPREAD.step) / SPREAD.step;'],
  'k leaking past POINT B': ['backdrops/cyclical/cosmology.ts', 'if (!SPREAD.on || f < SPREAD_TO || f >= STILL_FROM) return 1;', 'if (!SPREAD.on || f < SPREAD_TO) return 1;\n  if (f >= STILL_FROM) return 1.25;'],
  'the hover on the size zoom': ['backdrops/cyclical/sim.ts', "  const view = viewAt(env.w, env.h, state.root.cam, spreadOf(state));\n  const at = cellToUniverse(view, x, y);\n  let best = -1;\n  let bestD = reach;", "  const view = viewAt(env.w, env.h, state.root.cam);\n  const at = cellToUniverse(view, x, y);\n  let best = -1;\n  let bestD = reach;"],
  'the floor at 1': ['backdrops/cyclical/sim.ts', ': Math.max(1 / k, t.z * by);', ': Math.max(1, t.z * by);'],
  'the pointer place on the size zoom (camForDot without k)': ['backdrops/cyclical/sim.ts', 'const s = Math.max(env.w / W, env.h / H) * z * spreadOf(state);', 'const s = Math.max(env.w / W, env.h / H) * z;'],
  // (The aim only picks which galaxy snaps to the pointer: its distances or placing without k changed no pick here (one is
  // under the pointer already). The zoom about the pointer is what keeps it there.)
  'the wheel zooms about the pointer on the size zoom (the dive drifts off it)': ['backdrops/cyclical/sim.ts', 'fold(whole(ux - (px - env.w / 2) / (base * z * k), HOME_CAM.x), W), y: fold(whole(uy - (py - env.h / 2) / (base * z * k), HOME_CAM.y), H)', 'fold(whole(ux - (px - env.w / 2) / (base * z), HOME_CAM.x), W), y: fold(whole(uy - (py - env.h / 2) / (base * z), HOME_CAM.y), H)'],
  'the sky from inside without the spread (websky)': ['backdrops/cyclical/websky.ts', 'const scale = (base * (web.k ?? 1)) / camera.focal;', 'const scale = base / camera.focal;'],
  'skyNow hands the sky no spread': ['backdrops/cyclical/dive.ts', ', k: spreadAt(cosmos.rails.f) };', ' };'],
  'the laid threads floored twice (drawLaid)': ['backdrops/cyclical/darkmatter.ts', '    const ox = fold(view.ox, view.ws);\n    const oy = fold(view.oy, view.hs);', '    const ox = Math.floor(fold(view.ox, view.ws));\n    const oy = Math.floor(fold(view.oy, view.hs));'],
  'the threads laid anew at every step of the spread': ['backdrops/cyclical/darkmatter.ts', 'if (own.wide > 0 && Math.abs(wide / own.wide - 1) < 0.125', 'if (own.wide > 0 && Math.abs(wide / own.wide - 1) < 0'],
  'GRAIN laid at the spread\'s size all the same': ['backdrops/cyclical/darkmatter.ts', 'const keep = GRAIN.on ? (view.k ?? 1) : 1;', 'const keep = 1;'],
  'GRAIN without the scatter (a lattice)': ['backdrops/cyclical/darkmatter.ts', 'const scatterOf = (view: DarkView): number => (GRAIN.on ? Math.min(1, (view.k ?? 1) - 1) : 0);', 'const scatterOf = (view: DarkView): number => 0 * (view.k ?? 1);'],
  'the threads laid afresh past an eighth (GL6c)': ['backdrops/cyclical/darkmatter.ts', 'if (fresh && own.shown.bucket >= 0) Object.assign(own, { wide, tall });', 'if (fresh && own.shown.bucket < -1) Object.assign(own, { wide, tall });'],
  'no new set on the new grid within one moment (GL6c review)': ['backdrops/cyclical/darkmatter.ts', '(own.shown.bucket !== field.bucket || regrid)', '(own.shown.bucket !== field.bucket)'],
  'GRAIN on as shipped': ['backdrops/cyclical/darkmatter.ts', 'export const GRAIN = { on: false };', 'export const GRAIN = { on: true };'],
};
const only = process.argv[2];
let bad = 0;
for (const [name, [file, from, to]] of Object.entries(PLANTS)) {
  if (only && !name.includes(only)) continue;
  const lib = path.join(ROOT, 'Temp', 'spread-plant-lib');
  fs.rmSync(lib, { recursive: true, force: true });
  fs.cpSync(path.join(ROOT, 'app', 'lib'), lib, { recursive: true });
  const f = path.join(lib, file);
  const raw = fs.readFileSync(f, 'utf8');
  const crlf = raw.includes('\r\n');
  const s = raw.replace(/\r\n/g, '\n');
  if (s.split(from).length !== 2) throw new Error(`plant "${name}" does not fit`);
  fs.writeFileSync(f, (crlf ? (x) => x.replace(/\n/g, '\r\n') : (x) => x)(s.replace(from, () => to)));
  const run = spawnSync(process.execPath, [path.join(ROOT, 'Temp', 'check-cyclical-spread.cjs')], { env: { ...process.env, SPREAD_LIB: lib }, encoding: 'utf8' });
  const caught = run.status !== 0;
  const why = ((run.stderr || '').match(/AssertionError[^\n]*/) || [''])[0].slice(0, 160);
  console.log(`${caught ? 'CAUGHT' : 'MISSED'}  ${name}${caught ? ': ' + why : ''}`);
  if (!caught) bad += 1;
}
fs.rmSync(path.join(ROOT, 'Temp', 'spread-plant-lib'), { recursive: true, force: true });
console.log(bad === 0 ? 'every plant caught' : `${bad} plant(s) missed`);
process.exit(bad === 0 ? 0 : 1);

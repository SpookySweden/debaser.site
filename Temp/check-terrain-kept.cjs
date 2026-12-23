/*
 * THE GROUND AT REST KEEPS ITS OWN PLACE (2026-12-23; app/lib/backdrops/starfieldplus/terrain/rest.ts, draw-bodies.ts).
 * A view at rest is drawn from samples taken over some pictures, for the view it was begun with. The world's turn in that view is handed over as a window
 * into the list of bodies being drawn (`s.frame.subarray`), and that list moves up as soon as one more body is in view: a moon rises, and the window holds
 * another body's turn. Until this day the ground was then another place's for a few pictures, and the sky another hour's.
 *   KEPT    the kept view's turn is the world's own, after a body has been put in the list before it;
 *   GOES ON the view is still at rest then (a list that moved is no reason to begin again), and the new picture's own turn is the one asked for.
 * Seen red: `--plant` takes the copy out of rest.ts, and KEPT must fail.
 * Run: npm run checks -- --names check-terrain-kept.cjs   (or: node Temp/check-terrain-kept.cjs)
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { makeLoader, TERRAIN } = require('./terrain-bake2/loader.cjs');

const REST = path.join(TERRAIN, 'rest.ts');
const COPY = '...(v.frame === undefined ? {} : { frame: Float64Array.from(v.frame) }), ';
function restStepOf(planted) {
  if (!planted) return makeLoader({})(REST).restStep;
  const text = fs.readFileSync(REST, 'utf8');
  if (!text.includes(COPY)) throw new Error('the plant found no place in rest.ts');
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'kept-')), 'rest.ts');
  fs.writeFileSync(file, text.replace(COPY, ''));
  return makeLoader({ [REST]: file })(REST).restStep;
}

const OWN = [0.6, 0, 0.8, 0, 1, 0, -0.8, 0, 0.6];
const OTHER = [0, 0, 1, 0, 1, 0, -1, 0, 0];
/** What is kept after the list has moved: the kept view's turn, whether it is still at rest, and the turn of the picture last seen. */
function run(planted) {
  const restStep = restStepOf(planted);
  const list = new Float64Array(18);
  list.set(OWN, 0);
  const [ts, seen] = [{}, {}];
  const camera = { px: 0, py: 0, pz: -1.01, rx: 1, ry: 0, rz: 0, dx: 0, dy: 1, dz: 0, fx: 0, fy: 0, fz: 1 };
  const view = (n, at) => ({ cx: 240, cy: 135, r: 135, away: Infinity, lx: 0, ly: 0, lz: -1, spin: 0, tilt: 0, frame: list.subarray(at, at + 9), camera: { ...camera }, clock: n / 60, weather: null, manmade: false, fovHalf: 0.5 });
  let n = 0;
  let rest = null;
  for (; n < 40 && (rest === null || rest.phase < 0); n += 1) rest = restStep(ts, seen, view(n, 0), 480, 270, true);
  if (rest === null) throw new Error('a still view never came to rest');
  // One more body in view: it stands where ours stood, and ours after it.
  list.set(OTHER, 0);
  list.set(OWN, 9);
  const kept = Array.from(ts.rest.view.frame);
  const next = restStep(ts, seen, view(n, 9), 480, 270, true);
  return { kept, after: Array.from(ts.rest.view.frame), last: Array.from(ts.rest.last.frame), atRest: next !== null };
}

const same = (a, b) => a.length === b.length && a.every((v, k) => v === b[k]);
const planted = process.argv.includes('--plant');
const got = run(planted);
const claims = [
  ['KEPT', same(got.kept, OWN) && same(got.after, OWN), `the kept view's turn is ${got.kept.join(' ')}, wanted ${OWN.join(' ')}`],
  ['GOES ON', got.atRest && same(got.last, OWN), `still at rest: ${got.atRest}; the last picture's turn ${got.last.join(' ')}`],
];
for (const [name, held, said] of claims) console.log(`${held ? 'ok  ' : 'FAIL'} ${name}: ${said}`);
const red = claims.filter(([, held]) => !held).length;
if (red === 0) console.log(`check-terrain-kept: ok (${claims.length} claims)`);
process.exit(red === 0 ? 0 : 1);

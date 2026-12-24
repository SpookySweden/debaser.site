/**
 * GALAXIES MEET: the hook of docs/lanes/galaxies-meet/HOOK.md, put into sim.ts IN MEMORY (sim.ts itself is held by other lanes and is
 * not touched), so that the film of the map is the map's own engine drawing a true meeting of its own hour. One pair has grains.
 */
const swap = (text, from, to) => {
  if (text.split(from).length !== 2) throw new Error(`the hook's place in sim.ts moved: ${from.slice(0, 60)}`);
  return text.replace(from, () => to);
};
const HOOK = `
import { aheadOf as pairAhead, drawPair, heartsOf } from './pair-draw';
import { hostOf, makePair, type Pair } from './pair-make';
export const PAIRS = { on: true, dots: new Set<number>(), pair: null as Pair | null, work: null as Generator<number, Pair, void> | null, f: 0, a: -1, b: -1, short: false, gas: 0.8, age: 0.3, last: null as unknown, strong: false, slices: 0, build: 8 };
/** (HOOK.md step 4) After the crowd: the pair's halos, the pair, its cores. */
function drawMeeting(state: CyclicalState, pixels: Uint32Array, view: LiftView, heat: Float32Array | null, floor: number): void {
  const { a, b, f } = PAIRS;
  const { w, h } = view;
  const traits = traitsOf(state.cycle);
  const c = newCrowd();
  const spots: { x: number; y: number }[] = [];
  // (Not from 'placed': that leaves out what is off the screen, and the visitor's rail often is while the visitor itself is here.)
  for (const i of [a, b]) {
    // (As placeDots does it; one nearer than the eye, or past where it fades, is held at LIFT.fade.)
    const seen = zoomOf(view.height, liftsOf(state.cycle).lift[i]);
    const zoom = seen > 0 ? Math.min(LIFT.fade, seen) : LIFT.fade;
    const s = baseOf(w, h) * zoom * (view.k ?? 1);
    const spot = { x: w / 2 + nearOn(state.rails.matterX[i] - view.x, W) * s, y: h / 2 + nearOn(state.rails.matterY[i] - view.y, H) * s };
    let light = 1;
    for (let n = 0; n < placed.n; n += 1) if (placed.dot[n] === i) light = placed.light[n];
    spots.push(spot);
    crowdAdd(c, spot.x, spot.y, smudgeRadius(zoom, traits[i]), litOf(inkOf(state, i, heat), light, floor), traits[i], 0, zoom, i, light);
  }
  if (Math.min(c.zoom[0], c.zoom[1]) < SMUDGE.shapeFrom / 2) return;
  // The visitor comes to the host's own depth as it comes: its zoom goes to the host's by the first pass (and the pair is made at that).
  const kindOf = (j: number) => ({ kind: KIND_IDS[c.trait[j] & 3], size: sizeOf(c.trait[j]) });
  const heavy = hostOf(kindOf(0), kindOf(1));
  const near = PAIRS.pair === null && PAIRS.work === null ? 1 : smooth(f / 0.25);
  const own = c.zoom[1 - heavy];
  const sizedAt = (zoom: number): void => { c.zoom[1 - heavy] = zoom; c.r[1 - heavy] = smudgeRadius(zoom, c.trait[1 - heavy]); };
  sizedAt(own * Math.pow(c.zoom[heavy] / own, near));
  const stamps: Stamp[] = [];
  const inks: Uint32Array[] = [];
  const cells: number[] = [];
  const young: number[] = [];
  for (let j = 0; j < 2; j += 1) {
    const stamp = stampFor(c, j, { state, heat, floor }, Infinity);
    if (stamp === null) return;
    stamps.push(stamp);
    inks.push(STAMP_NOW.tones.slice());
    cells.push(STAMP_NOW.cells);
    young.push(STAMP_NOW.young);
  }
  if (PAIRS.pair === null && PAIRS.work === null) PAIRS.work = makePair({
    a: { kind: KIND_IDS[c.trait[0] & 3], seed: stamps[0].seed, cells: cells[0], flat: stamps[0].flat, tilt: stamps[0].tilt, size: sizeOf(c.trait[0]) },
    b: { kind: KIND_IDS[c.trait[1] & 3], seed: stamps[1].seed, cells: cells[1], flat: stamps[1].flat, tilt: stamps[1].tilt, size: sizeOf(c.trait[1]) },
    dx: spots[1].x - spots[0].x, dy: spots[1].y - spots[0].y, short: PAIRS.short, gas: PAIRS.gas, age: PAIRS.age });
  for (let q = 0; q < PAIRS.build && PAIRS.pair === null && PAIRS.work !== null; q += 1) {
    const r = PAIRS.work.next();
    PAIRS.slices += 1;
    if (r.done === true) { PAIRS.pair = r.value; PAIRS.work = null; }
  }
  if (near === 1 && f < 0.25) return drawMeeting(state, pixels, view, heat, floor); // (just asked for: now as it stands)
  const pair = PAIRS.pair;
  const both: [number, number] = [cells[0], cells[1]];
  const at = pair === null ? [spots[0], spots[1]] : heartsOf(pair, f, spots[0], spots[1], cells[pair.swapped ? 1 : 0]);
  const host = pair !== null && pair.swapped ? 1 : 0;
  const one = pair !== null && f >= pair.swing.moments.meet;
  for (const g of one ? [host] : [0, 1]) shapeAt(pixels, w, h, at[g].x, at[g].y, c.r[g], c.colour[g], c.trait[g], c.zoom[g], longOf(c.zoom[g]), 1, false);
  if (pair === null) for (const g of [0, 1]) stampAt(pixels, w, h, at[g].x, at[g].y, stamps[g], cells[g], (tone, shift) => inks[g][(shift + 1) * 3 + tone - 1], young[g]);
  else {
    const fresh = mix(state.matterLut[(POTENTIAL_STEPS - 1) * BRIGHT_STEPS + BRIGHT_STEPS - 1], CORE, 0.3);
    PAIRS.last = { ...drawPair(pixels, w, h, pair, { f, at: at as [{ x: number; y: number }, { x: number; y: number }], cells: both, stamps: stamps as [Stamp, Stamp], inks: inks as [Uint32Array, Uint32Array], young: young as [number, number], fresh, floor, strong: PAIRS.strong }), at, cells };
    pairAhead(pair, f, both, 400);
  }
  for (const g of one ? [host] : [0, 1]) coreAt(pixels, w, h, at[g].x, at[g].y, c.colour[g], c.trait[g], c.zoom[g], cells[g], 1);
}
`;
/** `edit` for the kit's loader. */
function hooked(file, text) {
  if (file !== 'cyclical/sim.ts') return text;
  let s = swap(text, 'function drawDeep(', `${HOOK}\nfunction drawDeep(`);
  // step 3: the two leave the crowd
  s = swap(s, '    if (i === skip) {\n', '    if (PAIRS.on && PAIRS.dots.has(i)) continue;\n    if (i === skip) {\n');
  s = swap(s, '  crowdDraw(crowd, pixels, w, h, { state, heat, floor });\n}', '  crowdDraw(crowd, pixels, w, h, { state, heat, floor });\n  if (PAIRS.on && PAIRS.dots.size > 0) drawMeeting(state, pixels, view, heat, floor);\n}');
  return `${s}\nexport { coreAt };\n`;
}
module.exports = { hooked };

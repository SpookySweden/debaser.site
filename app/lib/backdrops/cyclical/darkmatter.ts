import { dye, mix, pixel, type Palette } from '../engine';
import { ease, scaleAt, SPREAD_TO, STILL_FROM } from './cycle';
import { drawClay } from './darkweb-draw';
import { patchIndexOf, placesOf as seatsOf } from './places';
import { advance, FALL as FALLS, H, LAG, matterAt, newState, oldHolesOf, patchRailsOf, W, webPlaceAt, type Cycle, type HolePlaces, type RailState } from './rails';
import { dustShown, risenAt } from './rim-look';
import { SEEING } from '../seeing/layers';
import { spreadAt } from './cosmology';
import { drawSoup, SOUP, soupNeedsOpening, soupOf, turnOf, type SoupFrom } from './soup';
import type { RoundView, SoupView } from './soup-grid';
import { inked, slideAll, standing, waysIn, type Ways } from './slide';

/**
 * CYCLICAL OMEGA's dark matter, UNSEEN (Luke, 2026-12-11: "you cannot see dark matter in real life only its affect"; "it
 * shouldnt be visible on its own glowing in a void, its supposed to be visible as a result of bending everything around it";
 * of the test pictures: "Stronger (Recommended)", "Yes, build it (Recommended)"). The grey goo is not drawn. What shows is
 * what it does:
 *
 * 1. THE FAR LIGHT: a sparse field of faint specks far behind the web, in two sheets that slide slower than it. Each is moved
 *    and drawn out by the slope of the goo's own density in front of it (as a lens does): gathered to the threads' ridges,
 *    drawn into short arcs along them and round the knots, a little brighter there. In the voids it is a few plain specks.
 * 2. SPARKS: a trickle of ordinary matter running along the hidden threads into the galaxies, taking its galaxy's colour.
 * 3. VAULTS: where each black hole of the cycle before was (`oldHolesOf`). Luke's cosmology (2026-12-12, COSMOLOGY.md, "Follow
 *    the model"; "in the current version i see there are initial black holes that shouldnt be there"): the old holes dissolve
 *    entirely, so no vault is drawn after the dispersal; its ring comes back only as the WELL at phase-lock (`WELLS`, part C5,
 *    not built yet). The places stay: the web is thicker there, and MIX's rainbow systems gather there.
 * 4. THE PINCH, THE BOUNCE, THE INFANT UNIVERSE, THE DISPERSAL, at the turn of the cycle (COSMOLOGY.md C3, C4): the old
 *    universe's holes fall into one point in their own colours, the point holds through the black, bursts, and they fly out to
 *    their places as knots of colour; each is a pulsing area of its own inks, a pale heart with rings of light running out of
 *    it (by the clock, so it pulses at every speed); at the dispersal they pour out along the threads this universe will grow
 *    and thin into the unseen. No black disc anywhere, at any moment.
 *
 * The far light is never brighter than half a young galaxy, a vault's ring never brighter than one, and neither comes within
 * two cells of one (one cell at the widest view). Dots only (the art rule).
 * Pure but for the buffer given and what is kept for a cycle; seeded, and by the cycle's clock alone, so one moment is the
 * same for everyone and a page opened part way through the opening joins it there.
 */

/** 'goo': the grey, as it was before, the way back (`sim.ts` still has its drawing). */
export const DARK: { look: 'unseen' | 'goo' } = { look: 'unseen' };

/** The size the universe is shown at: as the cycle has it (`cycle.ts`), but that unseen the new one opens at its full size. */
export function shownScale(f: number): number {
  return DARK.look === 'unseen' && f < SPREAD_TO ? 1 : scaleAt(f);
}

/** Specks on a screen of `area` cells, light against a young galaxy's, shift (cells a slope) and its most, the longest arc, sparks, the share of the voids' specks shown. */
export const HOW = { area: 640 * 360, count: 4600, light: 0.5, shift: 22, most: 8, arc: 11, sparks: 70, bare: 0.36 };
/** The light laid along the threads at the widest view, against the rest: how many times the specks, how many times as long, how much lighter, the share of the shift (so that it lies close along each thread); the share of the voids' specks left there. */
export const WIDE = { more: 4, arc: 3, tone: 0.75, shift: 0.6, bare: 0.12 };
/** How thick the goo must be against about it to start to bend what is behind it, and to bend it all it can. */
export const BENDS = { from: -0.15, full: 0.75 };
/** Where, as you come in, the far light thins out and is gone (the same as the grey's, `sim.ts` hazeAt), and the vaults: at the web's deepest zoom a galaxy's own sky takes over, and has neither. */
const THINS = { from: 12, to: 36 };
const SHUTS = { from: 14, to: 30 };
/**
 * Under this much light the far light thins by count as well, a speck at a time, to none at all where it is no longer drawn
 * (`LEAST`), rather than all at once: deep in, where the galaxies are few, it must not be most of what is lit (each speck is one
 * cell, so the least move changes all of them, and the dive's meter takes that for a cut).
 */
const FADES = 0.6;
const LEAST = 0.02;
const thinned = (z: number, over: { from: number; to: number }): number => (z <= over.from ? 1 : 1 - ease(Math.log(z / over.from) / Math.log(over.to / over.from)));

/** The far sheets: how fast each slides against the web at home (and how little of the zoom each takes). */
const SHEETS: readonly { pace: number; power: number }[] = [
  { pace: 0.7, power: 0.45 },
  { pace: 0.5, power: 0.3 },
];
/** The far light's dyes, by their share: cool, with a few reddened by distance. */
const FAR_DYES: readonly Parameters<typeof dye>[1][] = ['royal-blue', 'light-blue', 'royal-blue', 'orchid', 'light-blue', 'royal-blue', 'mint', 'orchid', 'light-blue', 'coral'];

/** FOUR WAYS OF SEEING: the far light in HEAT (old galaxies, their light stretched red) and in GASES (the thin gas of the threads: hydrogen). */
const HEAT_DYES: readonly Parameters<typeof dye>[1][] = ['light-red', 'coral', 'deep-red', 'tangerine', 'light-red', 'deep-red', 'vellum', 'coral', 'light-red', 'deep-red'];
const GAS_DYES: readonly Parameters<typeof dye>[1][] = ['daffodil', 'daffodil', 'sepia-ink', 'daffodil', 'sepia-ink', 'daffodil', 'mint', 'sepia-ink', 'daffodil', 'sepia-ink'];

/* ---------------------------------------------------------------- the goo's own density, as a field */

const FW = 256;
const FH = 128;
/**
 * `ridge`: how much thicker the goo is here than about (its logarithm against its own wide average): over 0 on the threads and
 * knots, under it in the voids. `gx`, `gy`: its slope. `c2`, `s2`: the way ACROSS the thread, as twice its angle, as long as
 * the thread is sure (0: no way, 1: a straight thread). `was`: the field before it, while it is still whole (its `bucket` under
 * this one's), and `since`: the moment this one took its place (-1: at once); `ready`: when it was whole; `as`, `glide`: `Glide`'s.
 */
type Field = { bucket: number; ridge: Float32Array; gx: Float32Array; gy: Float32Array; c2: Float32Array; s2: Float32Array; outside: number; was: Field | null; since: number; ready: number; as: number; glide: number };
/**
 * SAME FOR ALL: a cycle's fields. Each is made for a moment of the universe's own (its `bucket`), from where the goo is THEN, and takes its place at that moment:
 * so two people see one field, whenever they came and however many pictures a second they draw. `ahead`: those made for the moments to come (two at the most),
 * `spare`: what the next is made in; `back`: somebody has just come, and the one before this moment's is still to be made; `came`: when; `making`: the one being made, a stage a picture; `alone`: the cycle's goo by itself, `dots` where it is at a field's moment.
 */
type Fields = { at: number; steps: number; shown: Field; ahead: Field[]; spare: Field[]; target: Field | null; back: boolean; /** Home from a galaxy: this moment's is being made, and what stood there stands till then. */ late: boolean; came: number; /** How far apart its last two pictures were, and the two before them (ms). */ apart: number; before: number; making: Generator<number, void> | null; /** What of the one being made is done, and what the last one took (`piece`). */ done: number; takes: number; /** By when what is lacking is to be there (-1: nothing is). */ by: number; work: Float32Array[]; alone: Cycle & HolePlaces; dots: RailState };
const FIELDS = new WeakMap<object, Fields>();
const SIZE = FW * FH;
/** A field softened 1-2-1 each way `passes` times, `far` squares apart (it goes round, both ways). */
function soften(a: Float32Array, tmp: Float32Array, passes: number, far = 1): void {
  for (let pass = 0; pass < passes; pass += 1) {
    for (let y = 0; y < FH; y += 1) {
      const r = y * FW;
      for (let x = 0; x < far; x += 1) tmp[r + x] = (a[r + ((x - far) & (FW - 1))] + 2 * a[r + x] + a[r + x + far]) / 4;
      for (let i = r + far, end = r + FW - far; i < end; i += 1) tmp[i] = (a[i - far] + 2 * a[i] + a[i + far]) / 4;
      for (let x = FW - far; x < FW; x += 1) tmp[r + x] = (a[r + x - far] + 2 * a[r + x] + a[r + ((x + far) & (FW - 1))]) / 4;
    }
    for (let y = 0; y < FH; y += 1) {
      const u = ((y - far) & (FH - 1)) * FW;
      const r = y * FW;
      const d = ((y + far) & (FH - 1)) * FW;
      for (let x = 0; x < FW; x += 1) a[r + x] = (tmp[u + x] + 2 * tmp[r + x] + tmp[d + x]) / 4;
    }
  }
}

const newField = (): Field => {
  const make = (): Float32Array => new Float32Array(SIZE);
  return { bucket: -1, ridge: make(), gx: make(), gy: make(), c2: make(), s2: make(), outside: 0, was: null, since: -1, ready: -1, as: 0, glide: -1 };
};

/** How many moments a cycle's field has, and into how many slices the goo's places at one of them are cut. */
const MOMENTS = 400;
const SLICES = 32;
const bucketAt = (f: number): number => Math.floor(Math.min(f, STILL_FROM) * MOMENTS);
/** The first there is: from the moment the dust shows (`OPENING.dust`) the web's effects are drawn at all. */
const firstBucket = (): number => bucketAt(OPENING.dust);
/** The field at a moment of its own (`bucket`), a slice at a time. */
function* fieldThen(kept: Fields, field: Field, bucket: number, cycle: Cycle): Generator<number, void> {
  const { alone, dots, work } = kept;
  for (let part = 0; part < SLICES; part += 1) {
    // (`advance` moves a share of the dots only where the time has moved on: so each share is told that it has.)
    Object.assign(dots, { f: 0, t: -1 });
    advance(alone, dots, bucket / MOMENTS, { part, parts: SLICES });
    yield COSTS.slice;
  }
  yield* makeField(field, bucket, cycle, dots, work);
}

/**
 * Said by `fieldOf` for the picture being drawn: whether the page slept until it; and how long `GLIDES` is of the cycle.
 */
let slept = false;
let glides = 0;
/**
 * How much of the work ahead a picture does (`budgetOf`): THE PIECES ARE CUT TO THE TIME THERE IS. Everybody's set is due at its own moment, nine seconds on in an hour's cycle, 1.5 in one of ten minutes, and
 * all of it is some 80 ms: laid as fast as it went it stood in 45 pictures in a row, and one in twenty was slow by it. So a picture does its part of what is left till shortly before that moment (`early`, of the time
 * between two), and never more than a `most`-th of a set a sixtieth of a second. What somebody lacks
 * already, who has just come or comes home, he has within `lacks` (ms) of when he began to; and in the first `settles` of a page nothing is done. Where pictures are few (over `slow` ms
 * apart, twice running: one that was late is not made up for by the next) that is for each sixtieth, `few` at the most.
 */
const PACE = { early: 0.04, most: 45, lacks: 1900, settles: 100, slow: 20, few: 8, sandbox: 24 };
/**
 * What the kinds of work cost, in thousandths of a millisecond on the computer they were measured on: a slice of the goo's places, a grain counted, a square of the field gone over, a cell of the grid wiped, a speck
 * laid or put, an older speck looked at for a twin, a square of them counted up; how much of it is one piece, and the least one counts for. Counted, never timed: so the same picture is the same on every machine.
 */
const COSTS = { slice: 195, grain: 0.03, square: 0.0065, cell: 0.0027, laid: 0.17, put: 0.0095, look: 0.0104, sum: 0.001, piece: 200, least: 20 };
/** How much of that a field and a set take, where none has been made yet: a set by the cells of its grid. */
const TAKES = { field: 12_600, cell: 0.036 };
/** What this picture may still do of it (under 0: more was done than it had, and the next has so much less). */
let purse = 0;
/**
 * Whether the set before this moment's is still worth making for whoever has just come (ms): it is done and gone over to in about `takes`, and the next moment's needs `next` after it. With less left he sees this
 * moment's alone until all have gone over to it, or the next one's is there: either is sooner.
 */
const BEFORE = { takes: 2000, next: 2600 };
/** How much of this moment has to be left for its own field and set to be worth making where they are not there (somebody came just before it began), ms: else the next one's at once. */
const OWN = 1000;
function worthIt(f: number): boolean {
  const lasts = GLIDES / glides;
  const left = ((bucketAt(f) + 1) / MOMENTS - f) * lasts;
  return bucketAt(f) > firstBucket() && left > BEFORE.next && left - (1 / MOMENTS - TURN) * lasts > BEFORE.takes;
}
/** Everybody's own time, slow enough that each field and set is ready for its moment (the shortest cycle's is 1.5 seconds): what a page that slept missed can be made up. */
const follows = (view: Partial<DarkView>): boolean => view.shared === true && (view.lasts ?? 0) >= 1400 * MOMENTS;
/**
 * Whoever has just come, and whose machine was late, sees for a moment what stands (`as`: 256, all of it as it will be; 0, as it was), and comes from there to where everybody is
 * in a quarter of a second (`GLIDES`, ms) from the moment `glide` on (-1: he is there).
 */
type Glide = { as: number; glide: number };
const GLIDES = 250;
/** How far what goes over from the moment `due` on has gone (of 256), as this page shows it. */
function shownTurn({ as, glide }: Glide, due: number, f: number, over = TURN): number {
  const to = turned(due, f, over);
  const u = glide < 0 || glides <= 0 ? 1 : (f - glide) / glides;
  return u < 0 || u >= 1 ? to : Math.round(as + (to - as) * ease(u));
}

/**
 * The goo's field at this moment: at once the first time, then the next ones a stage a picture (`workOnField`), and the one before it, which the rest goes over from, first of all.
 * So too for a page that was hidden (`slept`: the clock went on, no step was made). For whoever comes back to the map from a galaxy the field he left stands until this moment's is made, a stage a
 * picture (`late`), and goes over to it in a quarter of a second: made at once it was 40 pieces of work in one picture.
 */
export function fieldOf(cycle: Cycle & HolePlaces, rails: RailState, view: Partial<DarkView> = {}): Field {
  const { f } = rails;
  const bucket = bucketAt(f);
  let kept = FIELDS.get(cycle);
  if (kept === undefined) {
    const alone = { ...cycle, matter: { ...cycle.matter, n: 0 } };
    FIELDS.set(cycle, (kept = { at: NaN, steps: NaN, shown: newField(), ahead: [], spare: [newField(), newField(), newField()], target: null, back: false, late: false, came: -1, apart: 0, before: 0, making: null, done: 0, takes: TAKES.field, by: -1, work: [0, 1, 2, 3].map(() => new Float32Array(SIZE)), alone, dots: newState(alone) }));
  }
  [slept, glides] = [false, follows(view) ? GLIDES / (view.lasts ?? 1) : 0];
  if (kept.at === f) return kept.shown;
  const apart = (f - kept.at) * (view.lasts ?? 0);
  slept = follows(view) && (f - kept.at) * MOMENTS > 0.5 && (view.steps ?? Infinity) - kept.steps <= 6;
  const away = follows(view) && (f - kept.at) * MOMENTS > 0.5;
  // (Back from a galaxy, or shown again: that was no slow picture.)
  Object.assign(kept, { at: f, steps: view.steps ?? NaN, apart: away ? 0 : apart, before: kept.apart });
  const whole = (n: number): Field => {
    const field = kept.spare.pop() ?? newField();
    allOf(fieldThen(kept, field, n, cycle));
    return Object.assign(field, { was: null, since: -1, ready: -1, glide: -1 });
  };
  const drop = (): void => {
    kept.spare.push(...kept.ahead.splice(0));
    if (kept.target !== null) kept.spare.push(kept.target);
    Object.assign(kept, { target: null, making: null, back: false, late: false });
  };
  // A first look, or a jump along the cycle (SANDBOX's strip): all of it now.
  if (kept.shown.bucket < 0 || slept || (!away && !kept.late && Math.abs(bucket - kept.shown.bucket) > 4)) {
    const comes = (kept.shown.bucket < 0 || slept) && follows(view);
    const have = [kept.shown.was, kept.shown, ...kept.ahead.splice(0)].filter((one) => one !== null);
    drop();
    kept.shown.was = null;
    // (What is there already is kept.)
    kept.shown = have.find((one) => one.bucket === bucket) ?? whole(bucket);
    Object.assign(kept.shown, { was: null, since: -1, glide: -1 });
    for (const one of have) if (one !== kept.shown) kept.spare.push(one);
    if (comes) Object.assign(kept, { came: f, back: worthIt(f) });
    return kept.shown;
  }
  // (Time run back: what was made for later is of no use.)
  if (bucket < kept.shown.bucket && kept.target?.bucket !== bucket && kept.ahead[0]?.bucket !== bucket) drop();
  while (kept.ahead.length > 0 && kept.ahead[0].bucket <= bucket) {
    const next = kept.ahead.shift() as Field;
    if (kept.shown.was !== null) kept.spare.push(kept.shown.was);
    kept.shown.was = null;
    // (At its own moment; one that was late, or that time was run back to, from now on.)
    const [due, inTurn] = [next.bucket / MOMENTS, next.bucket === kept.shown.bucket + 1];
    const late = next.ready > due || next.bucket <= kept.shown.bucket;
    kept.shown = Object.assign(next, { was: kept.shown, since: late && !(inTurn && follows(view)) ? f : due, as: 0, glide: late ? f : -1 });
  }
  if (away && bucket - kept.shown.bucket > 1) {
    drop();
    kept.late = true;
  }
  return kept.shown;
}
/** A picture's work on the fields to come: a stage of the next one. */
function workOnField(cycle: Cycle, f: number): void {
  const kept = FIELDS.get(cycle);
  if (kept === undefined) return;
  const bucket = bucketAt(f);
  // (Gone over altogether meanwhile, or the next is on: the one before is of no use any more.)
  if (kept.back && (kept.shown.bucket !== bucket || turned(bucket / MOMENTS, f) === 256)) {
    if (kept.target !== null && kept.target.bucket < bucket) {
      kept.spare.push(kept.target);
      Object.assign(kept, { target: null, making: null });
    }
    kept.back = false;
  }
  // (Another moment has begun meanwhile: what stands goes over to that one's.)
  if (kept.late && kept.target !== null && kept.target.bucket !== bucket) {
    kept.spare.push(kept.target);
    Object.assign(kept, { target: null, making: null });
  }
  if (kept.making === null) {
    const last = kept.ahead.at(-1)?.bucket ?? kept.shown.bucket;
    const own = glides > 0 && last === bucket - 1 && ((bucket + 1) / MOMENTS - f) * (GLIDES / glides) > OWN;
    const target = kept.late ? bucket : kept.back ? bucket - 1 : own || kept.shown.bucket > bucket ? bucket : Math.max(last + 1, bucket + 1);
    if (!kept.back && !kept.late) if (kept.ahead.length >= 2 || target > bucketAt(1) || (target <= bucket && kept.ahead.length > 0)) return;
    kept.target = kept.spare.pop() ?? newField();
    kept.target.bucket = target;
    kept.making = fieldThen(kept, kept.target, target, cycle);
    kept.done = 0;
  }
  if (!piece(kept.making, kept) || kept.target === null) return;
  kept.takes = kept.done;
  Object.assign(kept.target, { was: null, ready: f, glide: -1 });
  if (kept.shown.was !== null && (kept.back || kept.late)) kept.spare.push(kept.shown.was);
  if (kept.late) {
    // (Over to it from what stood there, all of it: `since` -1.)
    kept.shown.was = null;
    kept.shown = Object.assign(kept.target, { was: kept.shown, since: -1, as: 0, glide: f });
    Object.assign(kept, { late: bucket - kept.shown.bucket > 1, back: kept.shown.bucket === bucket && worthIt(f), came: f, target: null, making: null });
    return;
  }
  if (kept.back) Object.assign(kept.shown, { was: kept.target, since: bucket / MOMENTS, as: 256, glide: f });
  else kept.ahead.push(kept.target);
  kept.back = false;
  Object.assign(kept, { target: null, making: null });
}
/** The field made for the moment after this one's, if it is there. */
const fieldNext = (cycle: Cycle, bucket: number): Field | null => FIELDS.get(cycle)?.ahead.find((one) => one.bucket === bucket + 1) ?? null;
/** How much of the goo is outside the holes: from one moment's to the next as the rest goes over. */
const outsideAt = (field: Field, f: number): number => (field.was === null ? field.outside : field.was.outside + ((field.outside - field.was.outside) * shownTurn(field, field.since, f)) / 256);

function* makeField(field: Field, bucket: number, cycle: Cycle, rails: RailState, work: Float32Array[]): Generator<number, void> {
  const [one1, one2, one3, tmp] = work;
  const n = cycle.goo.n;
  const { ridge, gx, gy, c2, s2 } = field;
  field.bucket = bucket;
  ridge.fill(0);
  let out = 0;
  for (let i = 0; i < n; i += 1) {
    if (rails.gooIn[i] === 1) continue;
    // (What the edge of the dark is coming for counts for less and less: the dust has no cut along it.)
    const there = dustShown(cycle, i, rails.t);
    out += there;
    ridge[Math.min(FH - 1, (rails.gooY[i] * FH) / H | 0) * FW + Math.min(FW - 1, (rails.gooX[i] * FW) / W | 0)] += there;
    if ((i + 1) % AT_ONCE === 0) yield AT_ONCE * COSTS.grain;
  }
  yield (n % AT_ONCE) * COSTS.grain;
  // (Softened a pass at a time: in one it is the same.)
  const pass = SIZE * COSTS.square;
  for (let k = 0; k < 2; k += 1) {
    soften(ridge, tmp, 1);
    yield pass;
  }
  const even = n / SIZE;
  for (let i = 0; i < SIZE; i += 1) ridge[i] = Math.log(0.25 + ridge[i] / even);
  yield pass;
  one1.set(ridge);
  for (const far of [2, 2, 5, 5]) {
    soften(one1, tmp, 1, far);
    yield pass;
  }
  for (let i = 0; i < SIZE; i += 1) ridge[i] -= 0.75 * one1[i];
  for (let y = 0; y < FH; y += 1) {
    const u = ((y - 1) & (FH - 1)) * FW;
    const r = y * FW;
    const d = ((y + 1) & (FH - 1)) * FW;
    for (let x = 0; x < FW; x += 1) {
      const sx = (ridge[r + ((x + 1) & (FW - 1))] - ridge[r + ((x - 1) & (FW - 1))]) / 2;
      const sy = (ridge[d + x] - ridge[u + x]) / 2;
      gx[r + x] = sx;
      gy[r + x] = sy;
      one1[r + x] = sx * sx - sy * sy;
      one2[r + x] = 2 * sx * sy;
      one3[r + x] = sx * sx + sy * sy;
    }
  }
  yield 2 * pass;
  for (const one of [one1, one2, one3]) for (let k = 0; k < 3; k += 1) {
    soften(one, tmp, 1);
    yield pass;
  }
  for (let i = 0; i < SIZE; i += 1) {
    c2[i] = one1[i] / (one3[i] + 1e-4);
    s2[i] = one2[i] / (one3[i] + 1e-4);
  }
  field.outside = n > 0 ? out / n : 0;
}

/** The field at a place in the universe, between its squares: its slope, how thick (`here`), and the way along the thread (`alongX`, `alongY`, sure by `sure`). */
let slopeX = 0;
let slopeY = 0;
let here = 0;
let alongX = 0;
let alongY = 0;
let sure = 0;
function slopeAt(f: Field, x: number, y: number): void {
  const px = (x / W) * FW - 0.5;
  const py = (y / H) * FH - 0.5;
  const ix = Math.floor(px);
  const iy = Math.floor(py);
  const tx = px - ix;
  const ty = py - iy;
  const xa = ix & (FW - 1);
  const xb = (ix + 1) & (FW - 1);
  const ya = (iy & (FH - 1)) * FW;
  const yb = ((iy + 1) & (FH - 1)) * FW;
  const a = ya + xa;
  const b = ya + xb;
  const c = yb + xa;
  const d = yb + xb;
  const wa = (1 - tx) * (1 - ty);
  const wb = tx * (1 - ty);
  const wc = (1 - tx) * ty;
  const wd = tx * ty;
  slopeX = f.gx[a] * wa + f.gx[b] * wb + f.gx[c] * wc + f.gx[d] * wd;
  slopeY = f.gy[a] * wa + f.gy[b] * wb + f.gy[c] * wc + f.gy[d] * wd;
  here = f.ridge[a] * wa + f.ridge[b] * wb + f.ridge[c] * wc + f.ridge[d] * wd;
  const co = f.c2[a] * wa + f.c2[b] * wb + f.c2[c] * wc + f.c2[d] * wd;
  const si = f.s2[a] * wa + f.s2[b] * wb + f.s2[c] * wc + f.s2[d] * wd;
  sure = Math.sqrt(co * co + si * si);
  // Half the angle of (co, si), a quarter turn on.
  const cosine = sure > 1e-6 ? co / sure : 1;
  alongY = Math.sqrt(Math.max(0, (1 + cosine) / 2));
  alongX = si < 0 ? Math.sqrt(Math.max(0, (1 - cosine) / 2)) : -Math.sqrt(Math.max(0, (1 - cosine) / 2));
}

/* ---------------------------------------------------------------- small numbers */

const fold = (v: number, span: number): number => v - span * Math.floor(v / span);
const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const luma = (p: number): number => 0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * ((p >>> 16) & 255);
const BLACK = pixel(0, 0, 0);
function dealt(a: number, b: number, c: number): number {
  let v = Math.imul(a ^ 0x2f8a5c31, 0x9e3779b1) ^ Math.imul(b + 0x3c6ef372, 0x85ebca6b) ^ Math.imul(c + 0x1b873593, 0xc2b2ae35);
  v = Math.imul(v ^ (v >>> 15), 0x2c1b3c6d);
  v = Math.imul(v ^ (v >>> 12), 0x297a2d39);
  return (v ^ (v >>> 15)) >>> 0;
}

/* ---------------------------------------------------------------- the inks: every one held under the light allowed */

const TONES = 6;
/** Each far dye in `TONES` steps from the ground up to `light` of a young galaxy's light above it; `ring`: the same up to `RING` of it. */
type Inks = { palette: Palette | null; ground: number; light: number; far: Uint32Array; ring: Uint32Array; cap: number };
const INKS: Inks = { palette: null, ground: -1, light: -1, far: new Uint32Array(FAR_DYES.length * TONES), ring: new Uint32Array(FAR_DYES.length * TONES), cap: 0 };
const RING = 1;
/** `colour` mixed up from `ground` until it is `lift` brighter than it (all of it, if it never is). */
function lifted(ground: number, colour: number, lift: number): number {
  const room = luma(colour) - luma(ground);
  return mix(ground, colour, room <= 0 ? 0.35 : Math.min(0.75, lift / room));
}
let inkedIn: string = 'off';
function inksOf(palette: Palette, ground: number, light: number): Inks {
  if (INKS.palette === palette && INKS.ground === ground && INKS.light === light && inkedIn === SEEING.layer) return INKS;
  inkedIn = SEEING.layer;
  INKS.palette = palette;
  INKS.ground = ground;
  INKS.light = light;
  // A young galaxy not yet burning: what the faintest fresh dot of the web is drawn as (`sim.ts`, `DIM`).
  INKS.cap = Math.max(12, luma(mix(BLACK, dye(palette, 'light-blue'), 0.62)) - luma(ground));
  for (let k = 0; k < FAR_DYES.length; k += 1) {
    const c = dye(palette, SEEING.layer === 'heat' ? HEAT_DYES[k] : SEEING.layer === 'gases' ? GAS_DYES[k] : FAR_DYES[k]);
    for (let t = 0; t < TONES; t += 1) {
      INKS.far[k * TONES + t] = lifted(ground, c, (INKS.cap * light * (t + 1)) / TONES);
      INKS.ring[k * TONES + t] = lifted(ground, mix(c, dye(palette, 'light-blue'), 0.6), (INKS.cap * RING * (t + 1)) / TONES);
    }
  }
  return INKS;
}

/* ---------------------------------------------------------------- the vaults */

/** `wakes`: the hole of this cycle that will wake there (-1: none, it stays sealed all the cycle). */
export type Vault = { qx: number; qy: number; dot: number; seed: number; wakes: number };
const VAULTS = new WeakMap<object, Vault[]>();
/** Where every black hole of the cycle before was (in `oldHolesOf`'s own order): each rides the web on the goo dot nearest it. */
export function vaultsOf(cycle: Cycle): Vault[] {
  const kept = VAULTS.get(cycle);
  if (kept !== undefined) return kept;
  const out: Vault[] = [];
  for (const hole of oldHolesOf(cycle.n, cycle.spread, cycle.holes)) {
    const c = Math.min(cycle.goo.cols - 1, Math.floor((hole.qx / W) * cycle.goo.cols));
    const r = Math.min(cycle.goo.rows - 1, Math.floor((hole.qy / H) * cycle.goo.rows));
    const wakes = cycle.holes.findIndex((h) => h.qx === hole.qx && h.qy === hole.qy);
    out.push({ qx: hole.qx, qy: hole.qy, dot: r * cycle.goo.cols + c, seed: dealt(c, r, cycle.n), wakes });
  }
  VAULTS.set(cycle, out);
  return out;
}
/** Where a vault is now, in the universe. */
export function vaultAt(v: Vault, cycle: Cycle, rails: RailState): { x: number; y: number } {
  return { x: fold(rails.gooX[v.dot] + v.qx - cycle.goo.qx[v.dot], W), y: fold(rails.gooY[v.dot] + v.qy - cycle.goo.qy[v.dot], H) };
}
/**
 * Whether vaults are drawn at all. Off: Luke's model has the old holes dissolve entirely ("Follow the model", 2026-12-12), and
 * the ring returns only as the WELL at phase-lock, a carried hole's moment before it is born (COSMOLOGY.md C5 and C6, after
 * Luke has seen the opening). Until then nothing is drawn where a hole was.
 */
export const WELLS = { on: false };
/** A vault's ring, in cells, at this zoom; its black disc is `DISC` of it. */
export const vaultRing = (z: number): number => Math.min(11, 3.6 * z ** 0.34);
const DISC = 0.66;
/** The screen, in cells, a vault's ring is measured on for `matterInVault`: the widest view of the usual one (`HOW.area`). */
const VAULT_SCREEN = { w: 640, h: 360 };
/**
 * COLOURS MIX (Luke, 2026-12-11: "much more common inside black hole vaults"): whether the galaxy of patch `patch` lit inside a
 * sealed vault, within its ring as the widest view draws it: read at its first light and kept all its life, so its suns never change
 * colour, whenever somebody comes and at every DETAIL (no dot is read). Only yes or no leaves this file (`dive.ts`'s `dotInVault`).
 * None in the old grey look, where a vault's hole has woken, or for a galaxy that never lights. (Since COSMOLOGY's C5 no vault
 * is drawn there; the place is still the old hole's.)
 */
export function matterInVault(cycle: Cycle & HolePlaces, patch: number): boolean {
  const lives = patchRailsOf(cycle);
  const lit = lives.ignite[patch];
  if (DARK.look !== 'unseen' || !(lit < Infinity)) return false;
  const reach = vaultRing(1) / Math.max(VAULT_SCREEN.w / W, VAULT_SCREEN.h / H);
  const { x, y } = webPlaceAt(cycle, lives.qx[patch], lives.qy[patch], lit - LAG);
  for (const v of vaultsOf(cycle)) {
    if (v.wakes >= 0 && cycle.holes[v.wakes].born <= lit) continue;
    const at = webPlaceAt(cycle, v.qx, v.qy, lit);
    const dx = x - at.x - W * Math.round((x - at.x) / W);
    const dy = y - at.y - H * Math.round((y - at.y) / H);
    if (dx * dx + dy * dy < reach * reach) return true;
  }
  return false;
}

/* ---------------------------------------------------------------- the glimpse: a figure that is only there from one line */

const GLIMPSE = { from: 3, dots: 620, held: 3, slip: 0.028, reach: 110, pale: 46, size: 4.2 };
/** The figure: a small tilted spiral's dots, a unit across its half, each with how far it slips and which way. */
type Figure = { x: Float32Array; y: Float32Array; dx: Float32Array; dy: Float32Array; tone: Uint8Array };
const FIGURES = new Map<number, Figure>();
function figureOf(seed: number): Figure {
  const kept = FIGURES.get(seed);
  if (kept !== undefined) return kept;
  const n = GLIMPSE.dots;
  const f: Figure = { x: new Float32Array(n), y: new Float32Array(n), dx: new Float32Array(n), dy: new Float32Array(n), tone: new Uint8Array(n) };
  const turn = ((seed & 1023) / 1024) * Math.PI;
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  for (let i = 0; i < n; i += 1) {
    const a = dealt(seed, i, 1);
    const b = dealt(seed, i, 2);
    const u = (i + 0.5) / n;
    // Two arms, wound a little over half a turn, thick at the heart and thin at the tips; seen tilted.
    const r = 0.28 + 0.72 * u ** 0.95;
    const loose = ((((a & 255) + ((a >>> 18) & 255)) / 510 - 0.5) * 1.5 * (1.1 - 0.6 * r));
    const th = (i & 1 ? Math.PI : 0) + Math.log(r / 0.28) * 2.9 + loose + (i % 9 === 8 ? ((a >>> 4) & 1023) / 160 : 0);
    const px = Math.cos(th) * r;
    const py = Math.sin(th) * r * 0.62;
    f.x[i] = px * c - py * s;
    f.y[i] = px * s + py * c;
    const slip = 0.25 + (0.75 * ((b >>> 10) & 1023)) / 1023;
    const way = ((b & 1023) / 1024) * Math.PI * 2;
    f.dx[i] = Math.cos(way) * slip;
    f.dy[i] = Math.sin(way) * slip;
    f.tone[i] = i % 9 === 8 ? 1 : Math.abs(loose) < 0.22 ? 4 : Math.abs(loose) < 0.45 ? 3 : 2;
  }
  FIGURES.set(seed, f);
  return f;
}
/** How far off the line a vault at (x, y) on a screen of w by h is, in cells: 0 is the place its figure is seen from. */
export function offLine(v: Vault, x: number, y: number, w: number, h: number): number {
  const way = (((v.seed >>> 12) & 1023) / 1024) * Math.PI;
  // The line passes near the middle of the screen, where a hand brings what it looks at.
  return (x - w / 2) * Math.cos(way) + (y - h / 2) * Math.sin(way) - (((v.seed >>> 22) & 63) - 32);
}

/* ---------------------------------------------------------------- the picture */

/** A round thing of a picture: its middle, its body, its light, and as far as anything of it is drawn (cells). */
export type Thing = { id: number; x: number; y: number; r: number; ring: number; reach: number };
/**
 * A picture that is laid again beside itself (WHOLE's, `survey.ts`): what crosses an edge of it comes in at the other. `bare`: the picture as it
 * was before what must be there only once was drawn on it, the black holes, or in the opening its glowing `places` (`kept`: this picture has one);
 * `hold`: how far a place left out stays out, 1, to 0 as the pour's light is everywhere.
 */
export type Round = { bare: Uint32Array; kept: boolean; places: Thing[]; hold: number };
/** (`Round`.) */
export function keepBare(round: Round, pixels: Uint32Array): void {
  if (round.bare.length !== pixels.length) round.bare = new Uint32Array(pixels.length);
  round.bare.set(pixels);
  round.kept = true;
}

/** The view, as `sim.ts`'s `View` has it: of what lies lowest, the web and its black holes (`lift.ts`). `seen`: the zoom the galaxies over it are seen at (unset: the same). */
export type DarkView = { readonly seen?: number; readonly tick?: number; /** How many steps the page has made, inside a galaxy too. */ readonly steps?: number; /** How long a cycle lasts on the sparks' clock (ms). */ readonly lasts?: number; /** The clock is everybody's (not SANDBOX's, nor on its way back from it). */ readonly shared?: boolean; /** The view was moved by hand (`View`). */ readonly free?: boolean; /** The clock runs so fast that a bright moment would be a flash: no soup (`soup.ts`). */ readonly fast?: boolean; /** DETAIL under HIGH. */ readonly rough?: boolean; /** WHOLE's picture (`Round`). */ readonly round?: Round; readonly s: number; readonly ox: number; readonly oy: number; readonly ws: number; readonly hs: number; readonly z: number; readonly cx: number; readonly cy: number; readonly k?: number };

/** Which cells of the frame this file lit (a cell lit and not marked is a galaxy's or a hole's). */
let mark = new Uint8Array(0);
/** What the last frame drew, for the pictures and the checks (`grid`: the width of the grid the threads shown were laid on; `keeps`: the one they keep now; `pieces`, `work`: of the fields and sets made, and what they cost (`COSTS`), since a check last set them to 0; `set`: what a field and a set cost together). */
export const DREW = { slid: 0, specks: 0, sparks: 0, vaults: 0, grid: 0, keeps: 0, pieces: 0, work: 0, set: 0 };
/** One piece of a field or a set made, if this picture may still (`purse`); whether that was the last of it. */
function piece(making: Generator<number, void>, by: { done: number }): boolean {
  if (purse <= 0) return false;
  const { done, value } = making.next();
  const cost = Math.max(COSTS.least, value ?? 0);
  DREW.pieces += 1;
  DREW.work += cost;
  by.done += cost;
  purse -= cost;
  return done === true;
}
/** All of it now. */
function allOf(making: Generator<number, void>): void {
  for (const cost of making) {
    DREW.pieces += 1;
    DREW.work += cost;
  }
}

/** The vaults in view this frame: the screen place of each, its ring, its number. */
const seen: { x: number; y: number; e: number; v: Vault; line: number }[] = [];
/** What is kept for a universe between frames: its far light's cells and inks, while nothing that moves them has moved, and its sparks. */
type Lot = { n: number; cells: Int32Array; ink: Uint32Array };
/** `key`: what it is seen through and made from. */
type Far = { key: string; palette: Palette | null; now: Lot };
const newLot = (): Lot => ({ n: 0, cells: new Int32Array(4096), ink: new Uint32Array(4096) });
/**
 * The web moves on a notch at a time (`Field`'s `bucket`), and the far light and the threads' light with it: not all in one
 * frame, which would be a tick, but a speck at a time over this much of the cycle (by the cycle's own moment, so paused it
 * stands). How many of 256 have gone over.
 */
const TURN = 1 / 500;
const turned = (from: number, f: number, over = TURN): number => (f < from ? 256 : Math.min(256, Math.floor(((f - from) / over) * 256)));
/** `light`, `ringed`, `near`: as last drawn (`light` -1: not yet). */
const OWNS = new WeakMap<object, { far: Far; threads: Threads; sparks: Spark[]; light: number; ringed: number; near: number; at: string; f: number; was: [number, number, number] }>();
/**
 * A roll comes in steps, and where the far light thins (`THINS`) one step can change much of it in a frame while the galaxies
 * hardly change: so its light follows the step over a few frames. A new view (more than this far in or out at once) is at once.
 */
const SETTLES = { by: 0.25, jump: 0.5 };
const settle = (was: number, aim: number): number => (Math.abs(aim - was) < 0.002 ? aim : was + (aim - was) * SETTLES.by);
/** How much of the light behind the web a universe's last picture showed (0 to 1): the far galaxies bent round it (`darkweb.ts`) come and go with it. */
export const behindLight = (cycle: Cycle): number => (DARK.look === 'goo' ? 0 : Math.max(0, OWNS.get(cycle)?.light ?? 0));
/** How lined up a vault's glimpse is, 0 to 1. */
function linedUp(off: number): number {
  return 1 - ease((Math.abs(off) - GLIMPSE.held) / GLIMPSE.pale);
}

/**
 * The dark matter's effects, over the galaxies' picture and under the black holes' (which bend it too): the far light, the
 * vaults, the sparks. `clock`: ms, for the sparks (it stands while SANDBOX is paused). `still`: reduced motion, or time running too fast to follow (no sparks, no opening).
 */
function drawWeb(pixels: Uint32Array, w: number, h: number, view: DarkView, cycle: Cycle & HolePlaces, rails: RailState, palette: Palette, groundGiven: number, clock: number, still: boolean, sparkInk: (dot: number) => number): void {
  DREW.specks = DREW.sparks = DREW.vaults = 0;
  if (DARK.look === 'goo') return;
  const ground = groundGiven === 0 ? BLACK : groundGiven;
  // The opening, calm too (its rings held still): never the bare black of the sealed vaults. Its floor is the gif's nigrosine in
  // every theme (a theme's own ground under the blue made it a flat lavender), going to what lies behind as it thins.
  let bare = ground;
  if (rails.f < OPENING.gone && !(soupHas(cycle) && !soupNeedsOpening(rails.f))) bare = drawOpening(pixels, w, h, view, cycle, rails, palette, dye(palette, 'nigrosine'), ground, clock, still);
  else if (!SOUP.on || rails.f >= SOUP.to) POURS.delete(cycle);
  if (rails.f < OPENING.dust) return;
  const field = fieldOf(cycle, rails, view);
  // The holes take the dust with the matter, so its effects go with it: none is left at POINT B.
  const there = Math.sqrt(outsideAt(field, rails.f));
  const come = ease((rails.f - OPENING.dust) / OPENING.comes);
  const near = view.seen ?? view.z;
  let own = OWNS.get(cycle);
  if (own === undefined) OWNS.set(cycle, (own = { far: { key: '', palette: null, now: newLot() }, threads: newThreads(), sparks: [], light: -1, ringed: 0, near: 1, at: '', f: -1, was: [-1, 0, 1] }));
  // (A step a frame: the same moment drawn again, at the same depth, is the same picture.)
  const at = `${view.tick ?? clock} ${near} ${view.cx} ${view.cy}`;
  const again = at === own.at && rails.f === own.f;
  own.f = rails.f;
  if (at !== own.at) Object.assign(own, { at, was: [own.light, own.ringed, own.near], near });
  const [wasLight, wasRinged, wasNear] = own.was;
  const follow = !still && wasLight >= 0 && Math.abs(Math.log(near / wasNear)) < SETTLES.jump;
  const light = follow ? settle(wasLight, there * come * thinned(near, THINS)) : there * come * thinned(near, THINS);
  const ringed = follow ? settle(wasRinged, there * thinned(near, SHUTS)) : there * thinned(near, SHUTS);
  Object.assign(own, { light, ringed });
  // (The threads to come are worked on before any show, so that no picture has to wait for them. A picture works on them or on the field, not on both.)
  // (And none for a step drawn again, or its two pictures were not one: 10 cells, in a window just resized.)
  if (!again) {
    purse = Math.min(0, own.threads.purse) + budgetOf(cycle, own.threads, view, field, rails.f);
    for (let [n, had] = [0, NaN]; n === 0 || (purse > 0 && purse !== had); n += 1) {
      had = purse;
      const busy = readyThreads(own.threads, view, cycle, field, rails.f, n > 0);
      if (!busy || (glides <= 0 && rails.f * MOMENTS - field.bucket > 0.5)) workOnField(cycle, rails.f);
    }
    own.threads.purse = purse;
  }
  if (Math.max(light, ringed) <= LEAST) return;
  const inks = inksOf(palette, ground, HOW.light);
  if (mark.length !== w * h) mark = new Uint8Array(w * h);
  else mark.fill(0);

  clearOf = near < 2.5 ? 1 : 2;
  seen.length = 0;
  // (Its pull is whole while its ring shuts: what it bends does not move as it goes.)
  const e = vaultRing(view.z);
  for (const v of WELLS.on ? vaultsOf(cycle) : []) {
    if (v.wakes >= 0 && rails.holeMass[v.wakes] > 0) continue;
    const at = vaultAt(v, cycle, rails);
    const x = fold(at.x * view.s - view.ox + view.ws / 2 - w / 2, view.ws) - view.ws / 2 + w / 2;
    const y = fold(at.y * view.s - view.oy + view.hs / 2 - h / 2, view.hs) - view.hs / 2 + h / 2;
    if (x > -80 && x < w + 80 && y > -80 && y < h + 80) seen.push({ x, y, e, v, line: view.z >= GLIMPSE.from ? linedUp(offLine(v, x, y, w, h)) : 0 });
  }
  DREW.vaults = seen.length;
  // The web as clay (`darkweb-draw.ts`), in the dark ages; under the opening's thinning colours only where they have gone.
  drawClay(pixels, w, h, view, cycle, rails, palette, ground, come * thinned(near, THINS), rails.f < OPENING.gone, bare);
  if (light > LEAST) {
    drawFar(own.far, pixels, w, h, view, field, rails.f, inks, light);
    drawThreads(own.threads, pixels, w, h, view, rails.f, inks, light);
  }
  if (WELLS.on) for (const one of seen) vault(pixels, w, h, one, view, inks, ringed * come, ringed, ground);
  if (!still && light > 0.02) sparks(own.sparks, pixels, w, h, view, cycle, rails, field, inks, ground, clock, sparkInk);
}

/** What this picture may do of the fields and threads to come (`PACE`), as `COSTS` count. */
function budgetOf(cycle: Cycle, own: Threads, view: DarkView, field: Field, f: number): number {
  const kept = FIELDS.get(cycle);
  if (kept === undefined) return 0;
  const bucket = bucketAt(f);
  const [wide, tall] = gridFor(view, f, field.bucket);
  const set = wide * tall * own.takes;
  const all = (DREW.set = kept.takes + set);
  const most = all / PACE.most;
  // (SANDBOX's clock, or one too fast for a set to be ready in its time: as quickly as it always went there, a field and a set beside each other.)
  if (glides <= 0) return all / PACE.sandbox;
  const lasts = GLIDES / glides;
  // (The first picture has none before it.)
  const apart = Math.min(kept.apart, kept.before) || 1000 / 60;
  const many = apart > PACE.slow ? Math.min(PACE.few, Math.round((apart * 60) / 1000)) : 1;
  const hidden = wideAt(view.z) <= 0;
  // (One that waits for this very moment takes its place in this picture.)
  const behind = !hidden && !(own.ready >= 0 && own.next.bucket === field.bucket) && (own.afresh || own.shown.bucket !== field.bucket || own.shown.wide !== wide || own.shown.tall !== tall);
  const back = kept.back || (!hidden && own.back);
  // (All of the page's code runs for the first time then: those are the longest pictures there are, without this.)
  if (kept.came >= 0 && (f - kept.came) * lasts < PACE.settles) return 0;
  const [ofField, ofSet] = [kept.making === null ? 0 : kept.done, own.making === null ? 0 : own.done];
  // What he lacks: this moment's own, and the one before it, which it is still going over from.
  const lack = (kept.back || kept.late ? kept.takes : 0) + (behind || back || (kept.late && !hidden) ? set : 0) + ((kept.late || own.afresh) && !hidden && worthIt(f) ? all : 0);
  if (lack === 0) kept.by = -1;
  else if (kept.by < 0) kept.by = f + PACE.lacks / lasts;
  // What is to be done by the next moment: that, its set, and the field of the one after it.
  const last = bucketAt(1);
  const next = Math.max(0, Math.min(2, last - bucket) - kept.ahead.length) * kept.takes + (!hidden && bucket < last && !(own.ready >= 0 && own.next.bucket > bucket) ? set : 0);
  // (One that takes more than the last did still goes on.)
  const least = kept.making !== null || own.making !== null ? 0.02 * all : 0;
  const till = (moment: number): number => Math.max(1, ((moment - f) * lasts) / Math.max(1, apart));
  const now = lack === 0 ? 0 : Math.max(least, lack - ofField - ofSet) / till(kept.by);
  return Math.min(many * most, Math.max(now, Math.max(least, lack + next - ofField - ofSet) / till((bucket + 1 - PACE.early) / MOMENTS)));
}

/** The web's threads as they will lie at `f` (the field's own `ridge`), a slice at a time. */
function* threadsThen(cycle: Cycle & HolePlaces, f: number): Generator<void, Float32Array> {
  const then = newState(cycle);
  for (let part = 0; part < 24; part += 1) {
    Object.assign(then, { f: 0, t: -1 });
    advance(cycle, then, f, { part, parts: 24 });
    yield;
  }
  const field = newField();
  // (What a piece cost is of no use here: the soup goes by the watch.)
  for (const all = makeField(field, 0, cycle, then, [0, 1, 2, 3].map(() => new Float32Array(SIZE))); all.next().done !== true; ) yield;
  return field.ridge;
}

/** (WEIGHT sees no light: there the map of the hidden web comes out of the opening as it does without a soup.) */
const soupOn = (): boolean => SOUP.on && DARK.look !== 'goo' && SEEING.layer !== 'weight';
/** What a cycle's soup is made from; kept, so that time run back into it finds it. */
const SOUP_FROM = new WeakMap<object, SoupFrom & { palette: Palette }>();
/**
 * The soup as made so far, while it is on (`SOUP.on`): null until it is all there. Its making goes on a part a picture from the pour's
 * start (1:12 of the hour), so it is there long before it is wanted; after a jump into it, 10 ms a picture: about a second. `now`: all of it at once (a sky's very first picture, half a second). `spare`: how long a picture the pour may take of it (ms), where no opening is drawn.
 */
function soupFor(cycle: Cycle & HolePlaces, f: number, palette: Palette, now = false, spare = 0): ReturnType<typeof soupOf> {
  if (!soupOn() || f < OPENING.pour || f >= SOUP.to) return null;
  let from = SOUP_FROM.get(cycle);
  // (Another palette, a theme's: other colours come loose. The old soup stands until the new one is made.)
  if (from !== undefined && from.palette !== palette) from = undefined;
  if (from === undefined || POURS.get(cycle)?.pour == null) {
    // (Before the soup the opening makes its pour itself, in `drawOpening`.)
    const pour = POURS.get(cycle)?.pour ?? (now || spare > 0 || f > SOUP.from ? pourOf(cycle, now ? Infinity : spare || OPENING.late) : null);
    // (Time run back into a soup already made: it goes on without; its pour is made again on the way, for the opening before it.)
    if (pour === null ? from === undefined || soupNeedsOpening(f) : pour.places.length === 0) return null;
    if (pour !== null && from === undefined) SOUP_FROM.set(cycle, (from = { palette, w: PW, h: PH, owner: pour.owner, level: pour.level, hue: pour.inks.map((k) => turnOf(dye(palette, INTENTS[k][0]))), thread: () => threadsThen(cycle, SOUP.to) }));
  }
  return from === undefined ? null : soupOf(cycle, from, now ? Infinity : f > SOUP.from ? OPENING.late : 0);
}
/** A jump into the soup before it is made: how much of it has come up since it was (0 to 1), and the step it last did. */
const RISING = new WeakMap<object, { tick: number; now: number }>();
const RISES = 1 / 24;
/** Whether the opening's colours turn into the soup in this picture: it is there, and all of it. (Said once a picture, before any of it is drawn.) */
let turning: object | null = null;
const soupHas = (cycle: object): boolean => turning === cycle;
let under = new Uint32Array(0);

/** The dark matter as it shows on the frame; and while the soup lasts, the soup, last of all of it. */
export function drawUnseen(pixels: Uint32Array, w: number, h: number, view: DarkView, cycle: Cycle & HolePlaces, rails: RailState, palette: Palette, groundGiven: number, clock: number, still: boolean, sparkInk: (dot: number) => number): void {
  const { f } = rails;
  const [ahead, fast] = [soupOn() && f >= OPENING.pour && f < SOUP.to, view.fast === true];
  const within = ahead && !fast && f > SOUP.from;
  // (A sky's very first picture has it at once; so has the one picture there is with motion off.)
  const soup = ahead ? soupStill(cycle, soupFor(cycle, f, palette, within && (still || (view.tick ?? 0) <= 1) && !LAST.has(sameKey(cycle)))) : null;
  // (After a stretch too fast for it, it comes up a dot at a time, as after a jump to it before it was made.)
  if (fast || (within && soup === null)) RISING.set(cycle, { tick: NaN, now: 0 });
  else if (!within) RISING.delete(cycle);
  turning = soup !== null && (RISING.get(cycle)?.now ?? 1) >= 1 ? cycle : null;
  if (f >= SOUP.to) LAST.delete(sameKey(cycle));
  drawWeb(pixels, w, h, view, cycle, rails, palette, groundGiven, clock, still, sparkInk);
  if (within && soup !== null) laySoup(pixels, w, h, view, cycle, soup, f, palette, groundGiven === 0 ? BLACK : groundGiven, view.tick ?? NaN);
}
/** The same universe made again in the middle of its soup (another DETAIL, AUTO's step): the soup it had is shown until its own is made. A few, for PARALLEL's panes; let go as the soup ends. */
const LAST = new Map<string, NonNullable<ReturnType<typeof soupOf>>>();
const sameKey = (cycle: Cycle): string => `${cycle.n} ${cycle.spread} ${cycle.holes[0]?.qx} ${cycle.holes[0]?.qy}`;
function soupStill(cycle: Cycle, soup: ReturnType<typeof soupOf>): ReturnType<typeof soupOf> {
  const key = sameKey(cycle);
  if (soup === null) return LAST.get(key) ?? null;
  if (LAST.get(key) !== soup) {
    LAST.delete(key);
    LAST.set(key, soup);
    if (LAST.size > 4) LAST.delete([...LAST.keys()][0]);
  }
  return soup;
}
/** The soup over the picture so far: all of it, or, after a jump into it before it was made, a dot at a time (no picture has it come in all at once). */
function laySoup(pixels: Uint32Array, w: number, h: number, view: SoupView, cycle: object, soup: NonNullable<ReturnType<typeof soupOf>>, f: number, palette: Palette, ground: number, tick: number): void {
  let rising = RISING.get(cycle);
  if (rising === undefined) RISING.set(cycle, (rising = { tick: NaN, now: 1 }));
  if (rising.tick !== tick) Object.assign(rising, { tick, now: Math.min(1, rising.now + RISES) });
  if (rising.now < 1) under = Uint32Array.from(pixels);
  drawSoup(pixels, w, h, view, soup, f, palette, ground);
  if (rising.now < 1) for (let i = 0; i < under.length; i += 1) if ((dealt(i % w, Math.floor(i / w), 23) & 1023) / 1024 >= rising.now) pixels[i] = under[i];
}
/**
 * The same soup from inside a galaxy's place (`x`, `y` of the map) at share `f`, the way `eye` looks: laid on `sky`, which holds what the empty sky
 * has of its own then. Says whether there is any; before it, while the opening pours, its making goes on.
 */
export function soupSky(sky: Uint32Array, w: number, h: number, eye: RoundView['eye'], rough: boolean, still: boolean, cycle: Cycle & HolePlaces, f: number, x: number, y: number, palette: Palette, groundGiven: number): boolean {
  if (!soupOn() || f < OPENING.pour || f >= SOUP.to) return false;
  const soup = soupStill(cycle, soupFor(cycle, f, palette, still && f > SOUP.from, f < SOUP.from ? OPENING.spare : OPENING.late));
  if (f <= SOUP.from) return false;
  if (soup === null) {
    RISING.set(cycle, { tick: NaN, now: 0 });
    return false;
  }
  laySoup(sky, w, h, { cx: x, cy: y, eye, rough }, cycle, soup, f, palette, groundGiven === 0 ? BLACK : groundGiven, NaN);
  return true;
}

/** How near a galaxy the far light may come: two cells, or at the widest view never right beside one, where the galaxies are a cell each and everywhere. */
let clearOf = 2;
const NEAR: readonly (readonly [number, number])[][] = [1, 2].map((of) => {
  const out: [number, number][] = [];
  for (let dy = -of; dy <= of; dy += 1) for (let dx = -of; dx <= of; dx += 1) if (Math.abs(dx) + Math.abs(dy) <= of * 2 - 1) out.push([dx, dy]);
  return out.sort((a, b) => Math.abs(a[0]) + Math.abs(a[1]) - Math.abs(b[0]) - Math.abs(b[1]));
});
let nearFor = -1;
let near = new Int32Array(0);
function crowded(pixels: Uint32Array, w: number, h: number, x: number, y: number): boolean {
  if (x >= 2 && x < w - 2 && y >= 2 && y < h - 2) {
    if (nearFor !== w * 4 + clearOf) {
      nearFor = w * 4 + clearOf;
      near = Int32Array.from(NEAR[clearOf - 1], ([dx, dy]) => dy * w + dx);
    }
    const i = y * w + x;
    for (let k = 0; k < near.length; k += 1) if (pixels[i + near[k]] !== 0 && mark[i + near[k]] === 0) return true;
    return false;
  }
  for (let dy = -clearOf; dy <= clearOf; dy += 1) {
    const yy = y + dy;
    if (yy < 0 || yy >= h) continue;
    const row = yy * w;
    const half = Math.min(clearOf, clearOf * 2 - 1 - Math.abs(dy));
    for (let dx = -half; dx <= half; dx += 1) {
      const xx = x + dx;
      if (xx < 0 || xx >= w) continue;
      const i = row + xx;
      if (pixels[i] !== 0 && mark[i] === 0) return true;
    }
  }
  return false;
}

function lightCell(pixels: Uint32Array, w: number, i: number, ink: number): void {
  // Two specks on one cell: the brighter shows.
  if (pixels[i] === 0 || luma(ink) > luma(pixels[i])) pixels[i] = ink;
  mark[i] = 1;
}

/**
 * Moves a point of the far light by what is in front of it: into `bentX`, `bentY`, how hard it is bent (`pull`, 0 to 1), and
 * the way it is drawn out (`wayX`, `wayY`, as long as `wayLong`, 0 to 1).
 */
let bentX = 0;
let bentY = 0;
let pull = 0;
let wayX = 0;
let wayY = 0;
let wayLong = 0;
/** How much of its light a speck keeps (it stands aside for a glimpse). */
let keeps = 1;
/** By the threads alone, at (`ux`, `uy`) of the universe. */
function gather(x: number, y: number, ux: number, uy: number, field: Field, most: number): void {
  slopeAt(field, ux, uy);
  const steep = Math.sqrt(slopeX * slopeX + slopeY * slopeY);
  bentX = x;
  bentY = y;
  pull = ease((here - BENDS.from) / (BENDS.full - BENDS.from));
  wayX = alongX;
  wayY = alongY;
  wayLong = sure * pull;
  if (steep > 1e-4) {
    // Gathered to the ridge, as a lens gathers: it crowds along the threads, and the voids empty.
    const size = (most * (1 - Math.exp((-steep * HOW.shift) / HOW.most))) / steep;
    bentX += slopeX * size;
    bentY += slopeY * size;
  }
}
function bend(x: number, y: number, w: number, h: number, view: DarkView, field: Field, most: number): void {
  gather(x, y, view.cx + (x - w / 2) / view.s, view.cy + (y - h / 2) / view.s, field, most);
  keeps = 1;
  for (let k = 0; k < seen.length; k += 1) {
    const one = seen[k];
    const dx = bentX - one.x;
    const dy = bentY - one.y;
    const b = Math.sqrt(dx * dx + dy * dy);
    if (b > one.e * 9 || b < 1e-3) continue;
    // A point's lens: what lies at b is seen at the greater root of t - e^2 / t = b.
    const t = (b + Math.sqrt(b * b + 4 * one.e * one.e)) / 2;
    bentX = one.x + (dx / b) * t;
    bentY = one.y + (dy / b) * t;
    if (one.line > 0) keeps *= 1 - 0.9 * one.line * (1 - ease((t / one.e - GLIMPSE.size) / 2));
    const p = Math.min(1, (2 * one.e) / t);
    if (p > 0.35) {
      pull = Math.max(pull, p);
      wayX = -dy / b;
      wayY = dx / b;
      wayLong = p;
    }
  }
}

const ARC_X = new Int32Array(64);
const ARC_Y = new Int32Array(64);

/** How much longer arcs and shifts are at this zoom. */
const grownBy = (z: number): number => Math.min(3, Math.max(1.5, z ** 0.35));

function keep(far: Lot, cell: number, ink: number): void {
  if (far.n === far.cells.length) {
    const [cells, inks] = [far.cells, far.ink];
    far.cells = new Int32Array(far.n * 2);
    far.ink = new Uint32Array(far.n * 2);
    far.cells.set(cells);
    far.ink.set(inks);
  }
  far.cells[far.n] = cell;
  far.ink[far.n] = ink;
  far.n += 1;
}
function drawFar(far: Far, pixels: Uint32Array, w: number, h: number, view: DarkView, field: Field, f: number, inks: Inks, light: number): void {
  // The specks gone over to the web's newest notch (`TURN`), the rest still by the one before.
  const over = field.was !== null && field.was.bucket < field.bucket ? shownTurn(field, field.since, f) : 256;
  let key = `${SEEING.layer} ${view.cx} ${view.cy} ${view.s} ${w} ${h} ${inks.ground} ${field.bucket} ${over >> 3} ${light.toFixed(2)}`;
  for (const one of seen) key += ` ${Math.round(one.x)},${Math.round(one.y)}`;
  if (key !== far.key || inks.palette !== far.palette) {
    Object.assign(far, { key, palette: inks.palette });
    far.now.n = 0;
    farLight(far.now, w, h, view, field, over, inks, light);
  }
  // The galaxies move under it, so which of it they hide is asked each frame.
  const { now } = far;
  const last = w * (h - 1) - 1;
  for (let k = 0; k < now.n; k += 1) {
    const i = now.cells[k];
    if (clearOf === 1 && i >= w && i < last) {
      // (The same, quicker. A cell at the screen's side asks one at its other side too: no harm.)
      if (mark[i] === 0 && (pixels[i] !== 0 || (pixels[i - 1] !== 0 && mark[i - 1] === 0) || (pixels[i + 1] !== 0 && mark[i + 1] === 0) || (pixels[i - w] !== 0 && mark[i - w] === 0) || (pixels[i + w] !== 0 && mark[i + w] === 0))) continue;
    } else {
      const x = i % w;
      if (crowded(pixels, w, h, x, (i - x) / w)) continue;
    }
    lightCell(pixels, w, i, now.ink[k]);
    DREW.specks += 1;
  }
}

/** `over`: how many of 256 of the specks go by `field`, the rest by the one before it (see `TURN`). */
function farLight(far: Lot, w: number, h: number, view: DarkView, now: Field, over: number, inks: Inks, light: number): void {
  // GL6b: the specks are counted as at today's distances and placed spread (`k`), so they drift apart with space and never re-deal.
  const spread = view.k ?? 1;
  const home = view.s / view.z / spread;
  const longer = grownBy(view.z);
  const most = HOW.most * longer;
  const bare = HOW.bare + (WIDE.bare - HOW.bare) * wideAt(view.z);
  const columns = Math.sqrt(((HOW.count * w * h) / HOW.area / SHEETS.length) * 2 * ((W * home) / w) * ((H * home) / h));
  const margin = most + 2;
  for (let sheet = 0; sheet < SHEETS.length; sheet += 1) {
    const grown = view.z ** SHEETS[sheet].power;
    const s = home * spread * SHEETS[sheet].pace * grown;
    const first = columns * SHEETS[sheet].pace;
    const left = view.cx - w / 2 / s;
    const top = view.cy - h / 2 / s;
    // As the view nears, finer lots fade in as the coarse ones spread, so there are always as many.
    const wanted = grown * grown;
    for (let lot = 0, sum = 1; lot === 0 || sum / 4 < wanted; lot += 1, sum *= 4) {
      const under = sum / 4;
      const share = lot === 0 ? 1 : clamp01((wanted - under) / (sum - under));
      const cols = Math.max(2, Math.round(lot === 0 ? first : first * Math.sqrt(sum - under)));
      const rows = Math.max(1, Math.round(cols / 2));
      const px = W / cols;
      const py = H / rows;
      const c0 = Math.floor((left - margin / s) / px) - 1;
      const c1 = Math.ceil((left + (w + margin) / s) / px);
      const r0 = Math.floor((top - margin / s) / py) - 1;
      const r1 = Math.ceil((top + (h + margin) / s) / py);
      for (let r = r0; r <= r1; r += 1) {
        const rr = fold(r, rows);
        for (let c = c0; c <= c1; c += 1) {
          const seed = dealt(fold(c, cols), rr, lot * 2 + sheet);
          const luck = ((seed >>> 20) & 1023) / 1024;
          if (share * 1.1 - luck <= 0) continue;
          const x = ((c + (seed & 1023) / 1024) * px - left) * s;
          const y = ((r + ((seed >>> 10) & 1023) / 1024) * py - top) * s;
          if (light < FADES && (dealt(seed, lot, 13) & 255) / 256 >= (light - LEAST) / (FADES - LEAST)) continue;
          const field = over < 256 && now.was !== null && (dealt(seed, lot, 11) & 255) >= over ? now.was : now;
          bend(x, y, w, h, view, field, most);
          const cx = Math.floor(bentX);
          const cy = Math.floor(bentY);
          if (cx < 0 || cx >= w || cy < 0 || cy >= h) continue;
          const more = dealt(seed, lot, 7);
          const u = (more & 1023) / 1024;
          // In the voids only some are seen; in front of the dark matter all are, brightened by it, as a lens does.
          const shown = Math.min(1, (share * 1.1 - luck) * 10) * Math.min(1, (bare + (1 - bare) * pull * 1.4 - ((more >>> 16) & 255) / 256) * 8);
          if (shown * keeps <= 0.12) continue;
          const tone = Math.min(1, (0.2 + 0.3 * u * u + 0.55 * pull * (0.5 + 0.5 * u)) * shown * keeps * light);
          const step = Math.min(TONES - 1, Math.floor(tone * TONES));
          const base = ((more >>> 10) % FAR_DYES.length) * TONES;
          const ink = inks.far[base + step];
          const arc = Math.min(40, Math.floor(1 + HOW.arc * longer * wayLong * wayLong * (0.35 + ((more >>> 20) & 255) / 300)));
          if (arc <= 1) {
            keep(far, cy * w + cx, ink);
          } else {
            // Drawn out along the thread (or round the knot): each half steps on along the field, so it curves as it does.
            let n = 0;
            ARC_X[n] = cx;
            ARC_Y[n] = cy;
            n += 1;
            const [sx, sy, dx, dy] = [bentX, bentY, wayX, wayY];
            for (let side = -1; side <= 1; side += 2) {
              let ax = sx;
              let ay = sy;
              let ux = dx * side;
              let uy = dy * side;
              const steps = side < 0 ? (arc - 1) >> 1 : arc >> 1;
              for (let q = 0; q < steps; q += 1) {
                ax += ux;
                ay += uy;
                ARC_X[n] = Math.floor(ax);
                ARC_Y[n] = Math.floor(ay);
                n += 1;
                let vx = 0;
                let vy = 0;
                for (let k = 0; k < seen.length; k += 1) {
                  const ddx = ax - seen[k].x;
                  const ddy = ay - seen[k].y;
                  const b = Math.sqrt(ddx * ddx + ddy * ddy);
                  if (b < seen[k].e * 4 && b > 0.5) {
                    vx = -ddy / b;
                    vy = ddx / b;
                  }
                }
                if (vx === 0 && vy === 0) {
                  slopeAt(field, view.cx + (ax - w / 2) / view.s, view.cy + (ay - h / 2) / view.s);
                  vx = alongX;
                  vy = alongY;
                }
                if (vx * ux + vy * uy < 0) {
                  vx = -vx;
                  vy = -vy;
                }
                ux = vx;
                uy = vy;
              }
            }
            // The cells of it that come too near a galaxy are left out.
            const dim = inks.far[base + Math.max(0, step - 2)];
            const mid = inks.far[base + Math.max(0, step - 1)];
            const back = (arc - 1) >> 1;
            for (let k = 0; k < n; k += 1) {
              const X = ARC_X[k];
              const Y = ARC_Y[k];
              // From its middle out: bright, less, least.
              const out = k === 0 ? 0 : k <= back ? k / (back + 1) : (k - back) / ((arc >> 1) + 1);
              if (X >= 0 && X < w && Y >= 0 && Y < h) keep(far, Y * w + X, out < 0.34 ? ink : out < 0.67 ? mid : dim);
            }
          }
        }
      }
    }
  }
}

/* ---------------------------------------------------------------- the widest view: the light laid along the threads */

/**
 * At the widest view the galaxies, a cell each, hide most of the far light, so there the threads have more of their own: the
 * light bent right along them, close and drawn out. It lies on the thread that bends it, so it goes with the web: it is made
 * once each of the field's moments (a piece of it a frame), over the whole universe at its widest size, and drawn by looking up.
 * `x`, `y`: its cells; `ink`: which of the inks; `luck`: its place in the fading as you come in; `on`: what is on each cell while a set is laid (its ink, one on, and its luck; 0: nothing); `cell`: which of the screen's cells each is on, seen as `seenAs` (-1: none).
 */
/** `wide` by `tall`: the grid it was laid on (GL6c: drawn on it, whatever the grid the next is laid on). */
/** `heirs`: for a set on another grid than the one before it, which of its own each of the older ones is (-1: none), so that the older ones' order goes over to its own a speck at a time (`drawTween`). */
/** `ways`: how each slides from the set before (`slide.ts`); `stands`: where each is, for a set with none (the first of a sky; one laid on another grid). */
type Laid = { ways: Ways | null; heirs: Int32Array | null; stands: Ways | null; pair: Int32Array | null; taken: Uint8Array | null; bucket: number; n: number; wide: number; tall: number; x: Int16Array; y: Int16Array; ink: Uint8Array; luck: Uint8Array; seenAs: string; cell: Int32Array };
/**
 * SAME FOR ALL: `shown`, on the screen; `was`, the one before, which it takes the place of from the moment `from`, over so much of the cycle (`over`); `next`, the one being made, or made and waiting
 * for its own moment (`ready`: since when; -1: not yet). `on`: `Laid`'s, while one is laid. `back`: `Fields`'; `afresh`: `shown` itself is being laid, out of sight.
 * `source`: the field the one being made is laid from, and the moment that was for: made into another's meanwhile (time jumped), what was laid from it is thrown away.
 */
type Threads = { at: number; from: number; over: number; back: boolean; afresh: boolean; missed: boolean; source: { field: Field; bucket: number } | null; shown: Laid; was: Laid; next: Laid; ready: number; making: Generator<number, void> | null; on: Uint16Array; /** A bit for each cell of `on` that has one; and whether both are empty. */ lit: Int32Array; clean: boolean; /** `Fields`' `done`; what a set takes for each cell of its grid; what the last picture left in the purse. */ done: number; takes: number; purse: number; room: Room } & Glide;
/** Which of the far dyes it takes, by turns: fewer of the strongest blue, which so much of it would turn it all to. */
const LAID_DYES = [1, 3, 0, 4, 3, 6, 8, 2];
const newLaid = (): Laid => ({ ways: null, heirs: null, stands: null, pair: null, taken: null, bucket: -1, n: 0, wide: 0, tall: 0, x: new Int16Array(0), y: new Int16Array(0), ink: new Uint8Array(0), luck: new Uint8Array(0), seenAs: '', cell: new Int32Array(0) });
const newThreads = (): Threads => ({ at: NaN, from: -1, over: TURN, back: false, afresh: false, missed: false, source: null, as: 0, glide: -1, shown: newLaid(), was: newLaid(), next: newLaid(), ready: -1, making: null, on: new Uint16Array(0), lit: new Int32Array(0), clean: true, done: 0, takes: TAKES.cell, purse: 0, room: newRoom() });
/** How much of it there is at this zoom: all at the widest, none from 4. */
const wideAt = (z: number): number => 1 - ease(Math.log2(z) / 2);

/** NO HITCH: so many specks (or grains) are gone through in a piece. */
const AT_ONCE = 12_000;
const SQUARES = 150_000;
/**
 * The lists the twins are found with, one lot for a universe's threads, set after set: made anew each time they had the browser clear its memory in the middle of a picture, 10 ms.
 * The older cells still free by square and dye: `at`, which each is in; `start`, where each square begins in `order`; `ox`, `oy`, the places of those in `order` on the newer's grid (far off, `GONE`, once one is taken);
 * `slot`, where in `order` each is. `same`: which older cell of its dye is on the very cell of each newer one (-1: none), as with more than half of them.
 */
type Room = { start: Int32Array; at: Int32Array; order: Int32Array; ox: Float64Array; oy: Float64Array; slot: Int32Array; same: Int32Array };
const newRoom = (): Room => ({ start: new Int32Array(0), at: new Int32Array(0), order: new Int32Array(0), ox: new Float64Array(0), oy: new Float64Array(0), slot: new Int32Array(0), same: new Int32Array(0) });
/** Room for the `older` and the `newer` (a tenth more than is asked for, or each set a little larger would want its own). */
function makeRoom(room: Room, older: number, newer: number): void {
  if (room.at.length < older) {
    const n = Math.ceil(older * 1.1);
    Object.assign(room, { at: new Int32Array(n), order: new Int32Array(n), slot: new Int32Array(n), ox: new Float64Array(n), oy: new Float64Array(n) });
  }
  if (room.same.length < newer) room.same = new Int32Array(Math.ceil(newer * 1.1));
}
/** The twins being found: the two sets, how much wider and taller the newer's grid is, the squares they are looked for in, and the lists. */
type Twins = Room & { now: Laid; was: Laid; wide: number; tall: number; rx: number; ry: number; pair: Int32Array; taken: Uint8Array; G: number; gw: number; gh: number; left: number };

/** Which square and dye each of the older cells still free from `j` to `end` is in, and how many are in each. */
function counted({ was, taken, rx, ry, G, gw, gh, at, start }: Twins, j: number, end: number): void {
  const dyes = FAR_DYES.length;
  const { x, y, ink } = was;
  for (; j < end; j += 1) {
    if (taken[j] !== 0) continue;
    const across = Math.floor(((x[j] + 0.5) * rx - 0.5) / G);
    const down = Math.floor(((y[j] + 0.5) * ry - 0.5) / G);
    const c = (Math.max(0, Math.min(gh - 1, down)) * gw + Math.max(0, Math.min(gw - 1, across))) * dyes + ((ink[j] / TONES) | 0);
    at[j] = c;
    start[c] += 1;
  }
}
/** Where each square ends, from how many are in each. */
function summed(start: Int32Array, c: number, end: number): void {
  for (let sum = c === 0 ? 0 : start[c - 1]; c < end; c += 1) start[c] = sum += start[c];
}
/** Those cells put in their squares' order, from the last to the first: so each square's end comes down to where it begins, and in a square they stay in their own order. */
function putIn({ was, taken, rx, ry, at, start, order, ox, oy, slot }: Twins, from: number, end: number): void {
  const { x, y } = was;
  for (let j = end - 1; j >= from; j -= 1) {
    if (taken[j] !== 0) continue;
    const q = (start[at[j]] -= 1);
    order[q] = j;
    slot[j] = q;
    ox[q] = (x[j] + 0.5) * rx - 0.5;
    oy[q] = (y[j] + 0.5) * ry - 0.5;
  }
}
/** The older cells still free, put in squares of `G`, by dye. */
function* twinSquares(t: Twins, G: number): Generator<number, void> {
  const { n } = t.was;
  const [gw, gh] = [Math.ceil(t.wide / G), Math.ceil(t.tall / G)];
  const squares = gw * gh * FAR_DYES.length;
  if (t.start.length < squares + 1) t.start = new Int32Array(squares + 1);
  else t.start.fill(0, 0, squares + 1);
  Object.assign(t, { G, gw, gh });
  yield squares * COSTS.sum * 0.3;
  // (The loops are functions of their own: in here, with a `yield` in them, they took twice as long.)
  for (let j = 0; j < n; j += AT_ONCE) {
    counted(t, j, Math.min(n, j + AT_ONCE));
    yield AT_ONCE * COSTS.put;
  }
  for (let c = 0; c <= squares; c += SQUARES) {
    summed(t.start, c, Math.min(squares + 1, c + SQUARES));
    yield SQUARES * COSTS.sum;
  }
  for (let j = n; j > 0; j -= AT_ONCE) {
    putIn(t, Math.max(0, j - AT_ONCE), j);
    yield AT_ONCE * COSTS.put;
  }
}

/** The nine squares in the order they are looked at: which each is row by row, how far down, how far across. */
const TURNS = [4, 0, 1, 2, 3, 5, 6, 7, 8];
const DOWNS = TURNS.map((turn) => ((turn / 3) | 0) - 1);
const ACROSS = TURNS.map((turn) => (turn % 3) - 1);
/** How many older cells the last `twinOf` looked at. */
let looked = 0;
const GONE = 1e9;
/** The nearest free older cell to the newer cell (`X`, `Y`) in its own square and the eight round it, of its dye, as its place in `order`; -1: none. */
function twinOf(X: number, Y: number, dye: number, t: Twins): number {
  const { wide, tall, ox, oy, G, gw, gh, start } = t;
  const dyes = FAR_DYES.length;
  const gx = Math.min(gw - 1, Math.floor(X / G));
  const gy = Math.min(gh - 1, Math.floor(Y / G));
  // (The nearest there could be in the squares to each side.)
  const toLeft = X - gx * G;
  const toRight = Math.max(0, Math.min((gx + 1) * G, wide - 0.5) - X);
  const toTop = Y - gy * G;
  const toFoot = Math.max(0, Math.min((gy + 1) * G, tall - 0.5) - Y);
  // (Only at the web's edge does anything lie round the other side.)
  const edge = gx === 0 || gy === 0 || gx >= gw - 1 || gy >= gh - 1 || wide <= 4 * G || tall <= 4 * G;
  const own = (gy * gw + gx) * dyes + dye;
  let best = -1;
  let rank = -1;
  let near = G * G + 1;
  looked = 9;
  // (Its own square first; of two as near, the one that comes first reading the nine row by row: `turn`.)
  for (let n = 0; n < 9; n += 1) {
    const turn = TURNS[n];
    const down = DOWNS[n];
    const across = ACROSS[n];
    const ex = across < 0 ? toLeft : across > 0 ? toRight : 0;
    const ey = down < 0 ? toTop : down > 0 ? toFoot : 0;
    if (ex * ex + ey * ey > near) continue;
    const c = edge ? (((gy + down + gh) % gh) * gw + ((gx + across + gw) % gw)) * dyes + dye : own + (down * gw + across) * dyes;
    const end = start[c + 1];
    let q = start[c];
    looked += end - q;
    for (; q < end; q += 1) {
      let dx = X - ox[q];
      let dy = Y - oy[q];
      if (edge && ox[q] !== GONE) {
        if (dx > wide / 2) dx -= wide;
        else if (dx < -wide / 2) dx += wide;
        if (dy > tall / 2) dy -= tall;
        else if (dy < -tall / 2) dy += tall;
      }
      const d = dx * dx + dy * dy;
      if (d < near || (d === near && turn < rank)) {
        near = d;
        best = q;
        rank = turn;
      }
    }
  }
  return best;
}
/** `same` for the newer cells from `i` to `end`: both sets lie row by row, so one walk along the two finds them all; which older cell it got to. Only for two on one grid. */
function onOneCell({ now, was, wide, same }: Twins, i: number, end: number, j: number): number {
  const { x, y, ink } = now;
  const { n, x: wasX, y: wasY, ink: wasInk } = was;
  for (; i < end; i += 1) {
    const cell = y[i] * wide + x[i];
    while (j < n && wasY[j] * wide + wasX[j] < cell) j += 1;
    if (j === n) return j;
    if (wasX[j] === x[i] && wasY[j] === y[i] && ((wasInk[j] / TONES) | 0) === ((ink[i] / TONES) | 0)) same[i] = j;
  }
  return j;
}
/** One bite: twins for the newer cells from `i` on; the cell it got to. */
function twinsFrom(t: Twins, i: number, bite: number): number {
  const { now, pair, taken, order, ox, same, slot } = t;
  for (let spent = 0; i < now.n && spent < bite; i += 1) {
    if (pair[i] >= 0) continue;
    // (None can be nearer than that.)
    const here = same[i];
    if (here >= 0 && taken[here] === 0) {
      pair[i] = here;
      taken[here] = 1;
      ox[slot[here]] = GONE;
      t.left -= 1;
      spent += 1;
      continue;
    }
    const best = twinOf(now.x[i], now.y[i], (now.ink[i] / TONES) | 0, t);
    spent += looked;
    if (best < 0) continue;
    pair[i] = order[best];
    taken[order[best]] = 1;
    ox[best] = GONE;
    t.left -= 1;
  }
  return i;
}

/**
 * Which of the older set's cells each of the newer set's is the same speck as (-1: none): the nearest cell of the same dye, in
 * widening rounds (10, 30, 60 cells), each older cell taken once. So a set slides into the next rather than swapping.
 * A bite at a time (NO HITCH: it was 70 ms in one picture, and more after a while away). The older are kept by square AND dye, the square the speck is in
 * is looked at first, and a square all of which is farther than the nearest yet is left out: the same twins, for a fifth of the looking.
 */
function* pairLaid(now: Laid, was: Laid, wide: number, tall: number, room = newRoom()): Generator<number, void> {
  now.pair = null;
  now.taken = null;
  now.ways = null;
  now.heirs = null;
  if (was.bucket < 0 || was.n === 0 || now.n === 0) return;
  // (GL6c: the one before may be on another grid: read on this one.)
  const [rx, ry] = [wide / was.wide, tall / was.tall];
  makeRoom(room, was.n, now.n);
  room.same.fill(-1, 0, now.n);
  const t: Twins = { ...room, now, was, wide, tall, rx, ry, pair: new Int32Array(now.n).fill(-1), taken: new Uint8Array(was.n), G: 0, gw: 0, gh: 0, left: now.n };
  if (was.wide === wide && was.tall === tall) for (let i = 0, j = 0; i < now.n; i += AT_ONCE) {
    j = onOneCell(t, i, Math.min(now.n, i + AT_ONCE), j);
    yield AT_ONCE * COSTS.put;
  }
  const bite = COSTS.piece / COSTS.look;
  for (const G of [6, 18, 54]) {
    yield* twinSquares(t, G);
    room.start = t.start;
    yield AT_ONCE * COSTS.put;
    for (let i = twinsFrom(t, 0, bite); i < now.n; i = twinsFrom(t, i, bite)) yield COSTS.piece;
    yield COSTS.piece;
    if (t.left * 50 < now.n) break;
  }
  now.pair = t.pair;
  now.taken = t.taken;
  now.ways = yield* waysIn(now, was);
  if (now.ways !== null) return;
  now.heirs = new Int32Array(was.n).fill(-1);
  for (let i = 0; i < now.n; i += 1) if (t.pair[i] >= 0) now.heirs[t.pair[i]] = i;
}

/**
 * WHERE NO SPECK OF THE THREADS MAY BE in this picture, a row to spare above and below: a cell that is lit, and one right beside a cell of a galaxy (those are not `mark`ed). Asked once a cell, not up to nine
 * things for every speck: in Luke's own window 270,000 are slid in a picture and one in twenty finds room. The same specks in the same cells.
 */
let full = new Uint8Array(0);
function filled(pixels: Uint32Array, w: number, h: number): Uint8Array {
  if (full.length !== w * (h + 2)) full = new Uint8Array(w * (h + 2));
  else full.fill(0);
  for (let i = 0, a = w, n = w * h; i < n; i += 1, a += 1) {
    if (pixels[i] === 0) continue;
    full[a] = 1;
    if (mark[i] === 0) full[a - 1] = full[a + 1] = full[a - w] = full[a + w] = 1;
  }
  return full;
}
/**
 * Each ink as it is at this light: so many whole tones down, and over the last `DIMS` of each tone from the one to the next. (Whole tones alone, all the threads of one ink went down in one picture:
 * at 44:43 of one hour the light passes 0.6, and 6,000 cells dropped a tone at once. Of the cycle's own moment and the zoom, as `light` is.)
 */
const DIMS = 0.3;
const litInks = new Uint32Array(FAR_DYES.length * TONES);
function inksIn(inks: Inks, light: number): Uint32Array {
  for (let ink = 0; ink < litInks.length; ink += 1) {
    const tone = (ink % TONES) * light;
    const at = ink - (ink % TONES) + Math.floor(tone);
    const part = (tone % 1) - 1 + DIMS;
    litInks[ink] = part > 0 ? mix(inks.far[at], inks.far[at + 1], part / DIMS) : inks.far[at];
  }
  return litInks;
}

/** Every speck slid by `e` (0 to 1) of the way from where it was to where it is; the ones with no twin come in and go out by their luck. */
function drawTween(now: Laid, was: Laid, e: number, share: number, wide: number, tall: number, pixels: Uint32Array, w: number, h: number, view: DarkView, inks: Inks, light: number): void {
  const by = view.s / view.z === wide ? view.z : view.ws / wide;
  const [ws, hs] = [Math.round(view.ws), Math.round(view.hs)];
  // (The difference floored, not each part: two floors made a tiny rescale slide whole bands a cell at once, GL6b.)
  const ox = fold(view.ox, view.ws);
  const oy = fold(view.oy, view.hs);
  const kept = light < FADES ? Math.floor(((light - LEAST) / (FADES - LEAST)) * 256) : 256;
  const cut = Math.floor(e * 256);
  const amp = scatterOf(view);
  // (Written out, not asked of a function for each speck: with half as many specks again it was most of the slowest pictures. The same cells.)
  const [left, top, right, foot] = [1, 1, w - 1, h - 1];
  const no = filled(pixels, w, h);
  const lit = inksIn(inks, light);
  let drawn = 0;
  const put = (cx: number, cy: number, ink: number, key: number): void => {
    const i = cy * w + cx;
    if (kept < 256 && Math.imul(key + 1, 0x85ebca6b) >>> 24 >= kept) return;
    if (clearOf > 1 && crowded(pixels, w, h, cx, cy)) return;
    pixels[i] = lit[ink];
    mark[i] = 1;
    no[i + w] = 1;
    drawn += 1;
  };
  // (GL6c: the one before may be on another grid: read on this one. By its width both ways, as it was drawn till now: by its height too, a whole number of rows, one speck in five stepped a cell up or down at once.)
  const [rx, ry] = [wide / was.wide, wide / was.wide];
  const [halfWide, halfTall] = [wide / 2, tall / 2];
  const { n, x, y, ink, luck: lucks } = now;
  const [wasX, wasY] = [was.x, was.y];
  const pair = now.pair as Int32Array;
  const { ways } = now;
  const plain = ways !== null && amp === 0 && kept === 256 && clearOf === 1;
  if (plain) drawn += slideAll(pixels, mark, no, lit, now, ways, cut, share, { w, h, by, ox, oy, ws, hs });
  const taken = now.taken as Uint8Array;
  const fade = (j: number): void => {
    if (taken[j] === 1 || was.luck[j] < cut || was.luck[j] >= share) return;
    let cx = Math.floor(((wasX[j] + 0.5) * rx - 0.5 + 0.5 + amp * (spot(j, 0) - 0.5)) * by - ox);
    if (cx < 0) cx += ws;
    let cy = Math.floor(((wasY[j] + 0.5) * ry - 0.5 + 0.5 + amp * (spot(j, 1) - 0.5)) * by - oy);
    if (cy < 0) cy += hs;
    if (cx < left || cx >= right || cy < top || cy >= foot || no[(cy + 1) * w + cx] !== 0) return;
    put(cx, cy, was.ink[j], j);
  };
  // (Onto another grid: first those that are not themselves yet, `inked`, in the older set's order, those with no twin among them; then the rest in their own. In its own order at once, 2,568 cells changed
  // hands in one picture, at 44:33 of one hour: of two that come to one cell the first has it, and those with no twin came last.)
  const { heirs } = now;
  const before = heirs === null || plain ? 0 : was.n;
  if (!plain) for (let q = 0; q < before + n; q += 1) {
    const i = q < before ? (heirs as Int32Array)[q] : q - before;
    if (i < 0) {
      fade(q);
      continue;
    }
    const luck = lucks[i];
    if (luck >= share) continue;
    const j = pair[i];
    if (before > 0 && q < before === (j < 0 || inked(i, cut))) continue;
    let X = x[i];
    let Y = y[i];
    if (j >= 0) {
      const X0 = (wasX[j] + 0.5) * rx - 0.5;
      const Y0 = (wasY[j] + 0.5) * ry - 0.5;
      let dx = X - X0;
      let dy = Y - Y0;
      if (dx > halfWide) dx -= wide;
      else if (dx < -halfWide) dx += wide;
      if (dy > halfTall) dy -= tall;
      else if (dy < -halfTall) dy += tall;
      X = X0 + dx * e;
      Y = Y0 + dy * e;
      // (`fold`, for what is never more than one width out.)
      if (X < 0) X += wide;
      else if (X >= wide) X -= wide;
      if (Y < 0) Y += tall;
      else if (Y >= tall) Y -= tall;
    } else if (luck >= cut) continue;
    let cx = Math.floor((amp === 0 ? X + 0.5 : X + 0.5 + amp * (spot(i, 0) - 0.5)) * by - ox);
    if (cx < 0) cx += ws;
    if (cx < left || cx >= right) continue;
    let cy = Math.floor((amp === 0 ? Y + 0.5 : Y + 0.5 + amp * (spot(i, 1) - 0.5)) * by - oy);
    if (cy < 0) cy += hs;
    if (cy < top || cy >= foot || no[(cy + 1) * w + cx] !== 0) continue;
    put(cx, cy, j < 0 || inked(i, cut) ? ink[i] : was.ink[j], i);
  }
  const gone = ways?.gone ?? null;
  if (before === 0) for (let k = 0, many = gone === null ? was.n : gone.length; k < many; k += 1) fade(gone === null ? k : gone[k]);
  DREW.specks += drawn;
  DREW.slid = n;
}

/** The rows of the web's threads on this grid. */
const rowsOf = (most: number): number => Math.max(2, Math.round(Math.sqrt(((WIDE.more * HOW.count * most) / HOW.area) * 2))) >> 1;

/** NO HITCH: the next set laid and its twins in the one before it found, in small pieces. */
function* nextThreads(own: Threads, out: Laid, was: Laid, field: Field, wide: number, tall: number): Generator<number, void> {
  yield* layThreads(own, out, field, wide, tall);
  yield* pairLaid(out, was, wide, tall, own.room);
}

function* layThreads(own: Threads, out: Laid, field: Field, wide: number, tall: number): Generator<number, void> {
  const most = wide * tall;
  if (out.x.length !== most) Object.assign(out, { x: new Int16Array(most), y: new Int16Array(most), ink: new Uint8Array(most), luck: new Uint8Array(most), cell: new Int32Array(0) });
  if (own.on.length !== most) Object.assign(own, { on: new Uint16Array(most), lit: new Int32Array((most + 31) >>> 5) });
  // (Each set wipes what it wrote: only one that was given up leaves something.)
  else if (!own.clean) {
    own.on.fill(0);
    own.lit.fill(0);
  }
  own.clean = false;
  out.n = 0;
  out.wide = wide;
  out.tall = tall;
  out.pair = null;
  out.taken = null;
  out.ways = null;
  out.heirs = null;
  out.stands = null;
  out.seenAs = '';
  out.bucket = field.bucket;
  const { on, lit } = own;
  // (Its room is a piece by itself: some millions of numbers.)
  yield most * COSTS.cell * 0.2;
  const longer = grownBy(1);
  const shift = HOW.most * longer * WIDE.shift;
  const cols = Math.max(2, Math.round(Math.sqrt(((WIDE.more * HOW.count * most) / HOW.area) * 2)));
  const rows = rowsOf(most);
  const [px, py] = [wide / cols, tall / rows];
  const { ridge, gx, gy, c2, s2 } = field;
  const lay = (x: number, y: number, ink: number, luck: number): void => {
    let cx = Math.floor(x);
    let cy = Math.floor(y);
    if (cx < 0 || cx >= wide) cx = fold(cx, wide);
    if (cy < 0 || cy >= tall) cy = fold(cy, tall);
    const cell = cy * wide + cx;
    const had = on[cell];
    if (had === 0) lit[cell >>> 5] |= 1 << (cell & 31);
    else if (((had & 255) - 1) % TONES >= ink % TONES) return;
    on[cell] = (luck << 8) | (ink + 1);
  };
  // (What `gather` and `slopeAt` say, written out: only as much of it as is asked for, and in numbers of its own. Kept in the file's, each was a small thing thrown away, some millions a set. The same sums in the same order.)
  for (let r = 0; r < rows; r += 1) {
    if (r > 0) yield cols * COSTS.laid;
    for (let c = 0; c < cols; c += 1) {
      const seed = dealt(c, r, 11);
      const x = (c + (seed & 1023) / 1024) * px;
      const y = (r + ((seed >>> 10) & 1023) / 1024) * py;
      const fx = (((x / wide) * W) / W) * FW - 0.5;
      const fy = (((y / tall) * H) / H) * FH - 0.5;
      const ix = Math.floor(fx);
      const iy = Math.floor(fy);
      const tx = fx - ix;
      const ty = fy - iy;
      const xa = ix & (FW - 1);
      const xb = (ix + 1) & (FW - 1);
      const ya = (iy & (FH - 1)) * FW;
      const yb = ((iy + 1) & (FH - 1)) * FW;
      const wa = (1 - tx) * (1 - ty);
      const wb = tx * (1 - ty);
      const wc = (1 - tx) * ty;
      const wd = tx * ty;
      const thick = ridge[ya + xa] * wa + ridge[ya + xb] * wb + ridge[yb + xa] * wc + ridge[yb + xb] * wd;
      const pulled = ease((thick - BENDS.from) / (BENDS.full - BENDS.from));
      const luck = dealt(seed, 11, 7);
      const shown = Math.min(1, (-0.25 + 1.75 * pulled - ((luck >>> 16) & 255) / 256) * 8);
      if (shown <= 0.12) continue;
      const slX = gx[ya + xa] * wa + gx[ya + xb] * wb + gx[yb + xa] * wc + gx[yb + xb] * wd;
      const slY = gy[ya + xa] * wa + gy[ya + xb] * wb + gy[yb + xa] * wc + gy[yb + xb] * wd;
      const co = c2[ya + xa] * wa + c2[ya + xb] * wb + c2[yb + xa] * wc + c2[yb + xb] * wd;
      const si = s2[ya + xa] * wa + s2[ya + xb] * wb + s2[yb + xa] * wc + s2[yb + xb] * wd;
      const certain = Math.sqrt(co * co + si * si);
      const cosine = certain > 1e-6 ? co / certain : 1;
      const dy = Math.sqrt(Math.max(0, (1 + cosine) / 2));
      const dx = si < 0 ? Math.sqrt(Math.max(0, (1 - cosine) / 2)) : -Math.sqrt(Math.max(0, (1 - cosine) / 2));
      const steep = Math.sqrt(slX * slX + slY * slY);
      let sx = x;
      let sy = y;
      if (steep > 1e-4) {
        const size = (shift * (1 - Math.exp((-steep * HOW.shift) / HOW.most))) / steep;
        sx += slX * size;
        sy += slY * size;
      }
      const long = certain * pulled;
      const u = (luck & 1023) / 1024;
      const step = Math.min(TONES - 1, Math.floor((0.2 + 0.3 * u * u + pulled * (0.275 + 0.275 * u + WIDE.tone)) * shown * TONES));
      const base = LAID_DYES[(luck >>> 10) & 7] * TONES;
      const arc = Math.min(40, Math.floor(1 + HOW.arc * longer * WIDE.arc * long * long * (0.35 + ((luck >>> 20) & 255) / 300)));
      lay(sx, sy, base + step, seed >>> 24);
      for (let side = -1; side <= 1; side += 2) {
        let ax = sx;
        let ay = sy;
        let ux = dx * side;
        let uy = dy * side;
        const steps = side < 0 ? (arc - 1) >> 1 : arc >> 1;
        for (let q = 1; q <= steps; q += 1) {
          ax += ux;
          ay += uy;
          // From its middle out: bright, then less.
          const far = q / (steps + 1);
          lay(ax, ay, base + Math.max(0, step - (far < 0.6 ? 0 : 1)), seed >>> 24);
          // (The field's squares are three cells here: the way along it is asked every third one. After the last there is nobody to ask it.)
          if (q % 3 !== 0 || q === steps) continue;
          const gX = (((ax / wide) * W) / W) * FW - 0.5;
          const gY = (((ay / tall) * H) / H) * FH - 0.5;
          const jx = Math.floor(gX);
          const jy = Math.floor(gY);
          const vx = gX - jx;
          const vy = gY - jy;
          const left = jx & (FW - 1);
          const right = (jx + 1) & (FW - 1);
          const top = (jy & (FH - 1)) * FW;
          const foot = ((jy + 1) & (FH - 1)) * FW;
          const ga = (1 - vx) * (1 - vy);
          const gb = vx * (1 - vy);
          const gc = (1 - vx) * vy;
          const gd = vx * vy;
          const cc = c2[top + left] * ga + c2[top + right] * gb + c2[foot + left] * gc + c2[foot + right] * gd;
          const ss = s2[top + left] * ga + s2[top + right] * gb + s2[foot + left] * gc + s2[foot + right] * gd;
          const known = Math.sqrt(cc * cc + ss * ss);
          const cs = known > 1e-6 ? cc / known : 1;
          const wy = Math.sqrt(Math.max(0, (1 + cs) / 2));
          const wx = ss < 0 ? Math.sqrt(Math.max(0, (1 - cs) / 2)) : -Math.sqrt(Math.max(0, (1 - cs) / 2));
          const turn = wx * ux + wy * uy < 0 ? -1 : 1;
          ux = wx * turn;
          uy = wy * turn;
        }
      }
    }
  }
  yield cols * COSTS.laid;
  // Put in the screen's own order, row by row: quicker drawn. (Only the cells there are, by their bits in `lit`; and each is wiped as it is read, for the next set.)
  const { x: outX, y: outY, ink: outInk, luck: outLuck } = out;
  let n = 0;
  for (let word = 0, till = AT_ONCE; word < lit.length; word += 1) {
    let bits = lit[word];
    if (bits === 0) continue;
    lit[word] = 0;
    for (; bits !== 0; bits &= bits - 1) {
      const cell = word * 32 + 31 - Math.clz32(bits & -bits);
      const had = on[cell];
      on[cell] = 0;
      const row = (cell / wide) | 0;
      outX[n] = cell - row * wide;
      outY[n] = row;
      outInk[n] = (had & 255) - 1;
      outLuck[n] = had >>> 8;
      n += 1;
    }
    if (n > till) {
      yield AT_ONCE * COSTS.put;
      till += AT_ONCE;
    }
  }
  out.n = n;
  own.clean = true;
  yield AT_ONCE * COSTS.put;
}

/**
 * GL6b, the other look for Luke (off: D11, 2026-12-18, keeps the swirls): the dark matter keeps its own grain as space spreads.
 * On, the threads are laid as at today's distances and placed spread, as the far light is: today's specks, drifting apart
 * like the galaxies, thinner as space grows (and never laid anew as the spread steps). Off, they are laid at the spread's own
 * size, a speck a cell, so they trace the stretched flow into big smooth swirls.
 */
export const GRAIN = { on: false };

/** With GRAIN, where in its spread cell a laid speck sits (0 to 1, its own), so today's specks drawn apart are not a lattice. */
const spot = (key: number, axis: number): number => (Math.imul(key + 1, axis === 0 ? 0x7feb352d : 0x9e3779b1) >>> 22) / 1024;
/** How far the specks scatter in their cells: none without GRAIN or the spread, all of a cell from k 2. */
const scatterOf = (view: DarkView): number => (GRAIN.on ? Math.min(1, (view.k ?? 1) - 1) : 0);

/** The grid the threads are laid on: a cell a screen cell at the place zoom, or with GRAIN at the size zoom (today's). */
export function threadGrid(view: DarkView): [number, number] {
  const keep = GRAIN.on ? (view.k ?? 1) : 1;
  return [Math.round((W * view.s) / view.z / keep), Math.round((H * view.s) / view.z / keep)];
}

/**
 * SAME FOR ALL: the grid of the set that is for the moment `bucket`. It grows with the spread by eighths (`EIGHTH`), at the same moments for everybody: between two of
 * them the set is drawn where the spread puts it (`by` in `drawThreads` is the screen's width over the grid's).
 */
const EIGHTH = Math.log(1.125);
function gridFor(view: DarkView, f: number, bucket: number): [number, number] {
  const k = GRAIN.on ? 1 : (view.k ?? 1);
  // (The spread of the set's own moment; a view that has another, a ride's lens or WHOLE's, by its own.)
  const then = k === spreadAt(f) ? spreadAt(bucket / MOMENTS) : k;
  const by = Math.exp(EIGHTH * Math.floor(Math.log(then) / EIGHTH + 1e-3)) / (view.k ?? 1);
  return [Math.round(((W * view.s) / view.z) * by), Math.round(((H * view.s) / view.z) * by)];
}
/**
 * The threads kept ready: the set of this moment on the screen, sliding in from the one before since the moment it is for, and the next one made meanwhile.
 * Says whether it had work to do. (A set and its twins hang on the two moments alone: whoever has the set of this one sees what everybody sees.)
 */
function readyThreads(own: Threads, view: DarkView, cycle: Cycle, field: Field, f: number, more: boolean): boolean {
  // (Come back from a galaxy the view is still too near for them: this moment's set is laid meanwhile, before any of it shows.)
  const kept = FIELDS.get(cycle);
  const [hidden, came, comes] = [wideAt(view.z) <= 0, kept?.came ?? -1, kept?.back === true || field.was?.bucket === field.bucket - 1];
  if (hidden && !(glides > 0 && came >= 0 && f - came < 8 * glides)) return false;
  const [wide, tall] = gridFor(view, f, field.bucket);
  const first = own.shown.bucket < 0;
  // (Home from a galaxy the field comes first: what was being made of the old one is for a moment gone by.)
  if (kept?.late === true && !first) {
    own.next.bucket = -1;
    Object.assign(own, { making: null, ready: -1, back: false, afresh: false });
    return false;
  }
  if (!more && own.at === f && own.shown.wide === wide && own.shown.tall === tall) return false;
  own.at = f;
  const now = field.bucket / MOMENTS;
  if ((first && !hidden && !own.afresh) || (slept && !more && own.shown.bucket !== field.bucket)) {
    // At once the first time, and for a page that slept: it stands, till the one before it is there too.
    allOf(layThreads(own, own.shown, field, wide, tall));
    Object.assign(own, { making: null, ready: -1, from: -1, over: TURN, glide: -1, back: comes, afresh: false });
    own.next.bucket = own.was.bucket = -1;
    return true;
  }
  // (Another than this moment's and not the one before it stands there, or none: this moment's is laid beside it, a bite a picture, and what stands goes over to it speck by speck; twins they have none.)
  if (glides > 0 && !own.afresh && own.shown.bucket !== field.bucket && own.shown.bucket !== field.bucket - 1) {
    own.next.bucket = -1;
    Object.assign(own, { ready: -1, back: false, missed: false, afresh: true, source: { field, bucket: field.bucket }, making: layThreads(own, own.next, field, wide, tall), done: 0 });
  }
  if (own.afresh) {
    if (own.making === null || own.source?.field.bucket !== own.source?.bucket) {
      own.next.bucket = -1;
      Object.assign(own, { afresh: false, making: null });
    } else if (piece(own.making, own)) {
      [own.was, own.shown, own.next] = [own.shown, own.next, own.was];
      own.next.bucket = -1;
      Object.assign(own, { afresh: false, making: null, from: -1, over: TURN, as: 0, glide: f, back: comes && worthIt(f) });
    }
    return true;
  }
  if (own.back) {
    // (As in `workOnField`: gone over altogether meanwhile, there is nothing to come from. Nor is there with no field before it to come, or in a window that has changed.)
    if (!comes || own.shown.bucket !== field.bucket || own.shown.wide !== wide || own.shown.tall !== tall || turned(now, f) === 256) {
      if (own.making !== null) Object.assign(own.shown, { pair: null, taken: null, ways: null, heirs: null });
      own.next.bucket = -1;
      Object.assign(own, { back: false, making: null });
    } else if (own.making === null && field.was?.bucket === field.bucket - 1) {
      const from = field.was;
      own.making = (function* () {
        // (In `next`'s room: what `shown` came from may still be going.)
        yield* layThreads(own, own.next, from, ...gridFor(view, f, from.bucket));
        yield* pairLaid(own.shown, own.next, wide, tall, own.room);
      })();
      own.done = 0;
    }
    if (own.back && own.making !== null) {
      if (piece(own.making, own)) {
        [own.was, own.next] = [own.next, own.was];
        own.next.bucket = -1;
        Object.assign(own, { making: null, back: false, from: now, as: 256, glide: f });
      }
      return true;
    }
  }
  // (In everybody's own time one that is for a moment gone by is thrown away, not shown late, or whoever was slow once stays a moment behind. Never two together: on a machine that slow it is shown.)
  if (glides > 0 && own.making === null && own.next.bucket >= 0 && own.next.bucket < field.bucket && !own.missed) {
    own.next.bucket = -1;
    own.missed = true;
  }
  const due = own.next.bucket / MOMENTS;
  const waits = own.making === null && own.next.bucket >= 0 && own.ready >= 0;
  if (waits && f >= due && turned(own.from, f, own.over) === 256) {
    // (In its own moment; one that was late, from now on, and there by the moment of the next: from then on it is as everybody has it.)
    const late = own.ready > due || (own.from >= 0 && own.from + own.over > due + 1e-9) || own.next.bucket <= own.shown.bucket;
    // (Late by a little, it glides to where everybody has it.)
    const near = late && glides > 0 && own.next.bucket === own.shown.bucket + 1 && own.next.bucket === field.bucket;
    Object.assign(own, { as: 0, glide: near ? f : -1 });
    own.over = late && !near ? Math.max(TURN / 8, Math.min(TURN, (bucketAt(f) + 1) / MOMENTS - f)) : TURN;
    [own.was, own.shown, own.next, own.from] = [own.shown, own.next, own.was, late && !near ? f : due];
    own.next.bucket = -1;
    own.missed = false;
  }
  if (own.making !== null && own.source !== null && own.source.field.bucket !== own.source.bucket) {
    own.making = null;
    own.next.bucket = -1;
  }
  if (own.making === null && (own.next.bucket < 0 || own.ready < 0)) {
    // The one for the next moment; where this moment's own is not there (time ran fast or back, the window changed), that first.
    const behind = own.shown.bucket !== field.bucket || own.shown.wide !== wide || own.shown.tall !== tall;
    const from = behind ? field : fieldNext(cycle, field.bucket);
    // (What is slid from is on the screen till then, and `next` has the room of the one before it.)
    if (from !== null) {
      own.making = nextThreads(own, own.next, own.shown, from, ...gridFor(view, f, from.bucket));
      Object.assign(own, { ready: -1, done: 0, source: { field: from, bucket: from.bucket } });
    }
  }
  if (own.making === null) return false;
  if (piece(own.making, own)) Object.assign(own, { making: null, ready: f, takes: own.done / (own.next.wide * own.next.tall) });
  return true;
}

function drawThreads(own: Threads, pixels: Uint32Array, w: number, h: number, view: DarkView, f: number, inks: Inks, light: number): void {
  const share = Math.ceil(wideAt(view.z) * 256);
  if (share <= 0) return;
  const part = shownTurn(own, own.from, f, own.over);
  [DREW.grid, DREW.keeps] = [own.shown.wide, own.shown.wide];
  if (own.shown.pair !== null && own.was.bucket >= 0 && part < 256) {
    drawTween(own.shown, own.was, part / 256, share, own.shown.wide, own.shown.tall, pixels, w, h, view, inks, light);
    return;
  }
  if (own.was.bucket >= 0 && part < 256) drawLaid(own.was, part, share, own.was.wide, pixels, w, h, view, inks, light);
  drawLaid(own.shown, 0, Math.min(share, part), own.shown.wide, pixels, w, h, view, inks, light);
}

function drawLaid(laid: Laid, least: number, share: number, wide: number, pixels: Uint32Array, w: number, h: number, view: DarkView, inks: Inks, light: number): void {
  const { n, x, y, ink, luck } = laid;
  // (Standing, each is at the end of its way: the same cells.)
  if (n > 0 && least === 0 && light >= FADES && clearOf === 1 && scatterOf(view) === 0) {
    const ways = laid.ways ?? (laid.stands ??= standing(laid));
    const by = view.s / view.z === wide ? view.z : view.ws / wide;
    DREW.specks += slideAll(pixels, mark, filled(pixels, w, h), inksIn(inks, light), laid, ways, 256, share, { w, h, by, ox: fold(view.ox, view.ws), oy: fold(view.oy, view.hs), ws: Math.round(view.ws), hs: Math.round(view.hs) });
    return;
  }
  const as = `${view.ox} ${view.oy} ${view.s} ${w} ${h}`;
  if (laid.cell.length !== x.length) Object.assign(laid, { cell: new Int32Array(x.length), seenAs: '' });
  const { cell } = laid;
  if (as !== laid.seenAs) {
    laid.seenAs = as;
    const by = view.s / view.z === wide ? view.z : view.ws / wide;
    const [ws, hs] = [Math.round(view.ws), Math.round(view.hs)];
    const ox = fold(view.ox, view.ws);
    const oy = fold(view.oy, view.hs);
    const amp = scatterOf(view);
    for (let k = 0; k < n; k += 1) {
      let cx = Math.floor((x[k] + 0.5 + amp * (spot(k, 0) - 0.5)) * by - ox);
      if (cx < 0) cx += ws;
      let cy = Math.floor((y[k] + 0.5 + amp * (spot(k, 1) - 0.5)) * by - oy);
      if (cy < 0) cy += hs;
      cell[k] = cx < 1 || cx >= w - 1 || cy < 1 || cy >= h - 1 ? -1 : cy * w + cx;
    }
  }
  const kept = light < FADES ? Math.floor(((light - LEAST) / (FADES - LEAST)) * 256) : 256;
  const no = filled(pixels, w, h);
  const lit = inksIn(inks, light);
  for (let k = 0; k < n; k += 1) {
    const i = cell[k];
    // (On a speck of the rest, that one stays.)
    if (i < 0 || no[i + w] !== 0 || luck[k] < least || luck[k] >= share) continue;
    if (kept < 256 && Math.imul(k + 1, 0x85ebca6b) >>> 24 >= kept) continue;
    if (clearOf > 1 && crowded(pixels, w, h, i % w, Math.floor(i / w))) continue;
    pixels[i] = lit[ink[k]];
    mark[i] = 1;
    no[i + w] = 1;
    DREW.specks += 1;
  }
}

function blackDisc(pixels: Uint32Array, w: number, h: number, x: number, y: number, r: number): void {
  for (let cy = Math.max(0, Math.floor(y - r)); cy <= Math.min(h - 1, Math.ceil(y + r)); cy += 1) {
    for (let cx = Math.max(0, Math.floor(x - r)); cx <= Math.min(w - 1, Math.ceil(x + r)); cx += 1) {
      const dx = cx + 0.5 - x;
      const dy = cy + 0.5 - y;
      if (dx * dx + dy * dy > r * r) continue;
      pixels[cy * w + cx] = BLACK;
      if (mark.length === w * h) mark[cy * w + cx] = 0;
    }
  }
}

/** One vault: the black disc, its hair-thin ring (two brighter arcs that go round as the view slides past), and its glimpse. */
function vault(pixels: Uint32Array, w: number, h: number, one: { x: number; y: number; e: number; v: Vault; line: number }, view: DarkView, inks: Inks, light: number, ring: number, ground: number): void {
  const { x, y, v } = one;
  const e = one.e * Math.min(1, ring * 4);
  // Inside its ring there is nothing at all.
  const inner = e - 0.6;
  for (let cy = Math.max(0, Math.floor(y - e)); cy <= Math.min(h - 1, Math.ceil(y + e)); cy += 1) {
    for (let cx = Math.max(0, Math.floor(x - e)); cx <= Math.min(w - 1, Math.ceil(x + e)); cx += 1) {
      const dx = cx + 0.5 - x;
      const dy = cy + 0.5 - y;
      if (dx * dx + dy * dy < inner * inner && (pixels[cy * w + cx] === 0 || mark[cy * w + cx] === 1)) {
        pixels[cy * w + cx] = ground;
        mark[cy * w + cx] = 1;
      }
    }
  }
  const steps = Math.max(16, Math.ceil(e * 9));
  const way = Math.atan2((y - h / 2) * 0.9 + 20, x - w / 2) * 2 + (v.seed & 7);
  const dyeAt = ((v.seed >>> 6) % FAR_DYES.length) * TONES;
  let last = -1;
  for (let k = 0; k < steps; k += 1) {
    const a = (k / steps) * Math.PI * 2;
    const cx = Math.floor(x + Math.cos(a) * e);
    const cy = Math.floor(y + Math.sin(a) * e);
    if (cx < 0 || cx >= w || cy < 0 || cy >= h) continue;
    const i = cy * w + cx;
    if (i === last || (pixels[i] !== 0 && mark[i] === 0)) continue;
    last = i;
    // Shutting, it thins a cell at a time (a ring one cell thick moves all of it at the least step in or out).
    if (ring < 0.7 && Math.imul(k + 1, 0x9e3779b1 ^ v.seed) >>> 24 >= (ring / 0.7) * 256) continue;
    const near = Math.cos(a - way);
    const tone = 0.75 + 0.25 * near * near;
    lightCell(pixels, w, i, inks.ring[dyeAt + Math.min(TONES - 1, Math.floor(tone * ring * TONES))]);
  }
  blackDisc(pixels, w, h, x, y, e * DISC);
  if (view.z < GLIMPSE.from) return;
  const off = offLine(v, x, y, w, h);
  const slipped = Math.max(0, Math.abs(off) - GLIMPSE.held) * GLIMPSE.slip * (off < 0 ? -1 : 1);
  if (Math.abs(off) > GLIMPSE.reach) return;
  const size = one.e * GLIMPSE.size;
  const figure = figureOf(v.seed);
  const fade = 1 - ease(Math.abs(off) / GLIMPSE.reach);
  const there = 0.3 + 0.7 * one.line;
  for (let i = 0; i < figure.x.length; i += 1) {
    const fx = figure.x[i] * size;
    const fy = figure.y[i] * size;
    const cx = Math.floor(x + fx + figure.dx[i] * slipped * size);
    const cy = Math.floor(y + fy + figure.dy[i] * slipped * size);
    if (cx < 0 || cx >= w || cy < 0 || cy >= h) continue;
    const dx = cx + 0.5 - x;
    const dy = cy + 0.5 - y;
    if (dx * dx + dy * dy < (e + 1.5) * (e + 1.5) || crowded(pixels, w, h, cx, cy)) continue;
    if (ring < 0.7 && Math.imul(i + 1, 0x85ebca6b ^ v.seed) >>> 24 >= (ring / 0.7) * 256) continue;
    const at = (i < figure.x.length * 0.3 ? 1 : i % 4 === 0 ? 3 : 0) * TONES;
    lightCell(pixels, w, cy * w + cx, inks.far[at + Math.min(TONES - 1, Math.floor(((figure.tone[i] + 2) / 6) * there * fade * light * TONES))]);
  }
}

/* ---------------------------------------------------------------- the sparks */

const SPARK = { steps: 26, step: 0.0022, life: 11_000, tail: 3 };
/**
 * A spark, and its road from out along a thread in to its galaxy (universe units). SAME FOR ALL: which galaxy's it is, and where that stood, is of the moment it set
 * out, whoever looks and since when; its road is led by the field shown (`now`), going over from the one before (`was`) as the far light does. `of`, `from`: that field and that one; `free`: dealt in a view moved by hand (home again, it is dealt anew).
 */
type Spark = { key: number; dot: number; x: number; y: number; side: number; step: number; free: boolean; of: Field | null; from: Field | null; at: number; was: Float32Array; now: Float32Array };

/** `f`: the share of the cycle it set out at; `step`: how far it goes a stretch, by the zoom of then. */
function makeSpark(key: number, cycle: Cycle, f: number, step: number, view: DarkView, w: number, h: number): Spark {
  const room = (): Float32Array => new Float32Array(2 * (SPARK.steps + 1));
  const out: Spark = { key, dot: -1, x: 0, y: 0, side: 1, step, free: view.free === true, of: null, from: null, at: -1, was: room(), now: room() };
  const { matter } = cycle;
  const { place } = seatsOf(cycle);
  for (let tries = 0; tries < 40 && out.dot < 0; tries += 1) {
    const i = dealt(key, tries, 3) % matter.n;
    // (Not one that is falling, nor one out in a void: no thread leads to it.)
    if (cycle.swallow[i] - f < FALLS || place[patchIndexOf(matter.qx[i], matter.qy[i])] === 0) continue;
    const at = matterAt(cycle, i, f);
    const sx = fold(at.x * view.s - view.ox, view.ws);
    const sy = fold(at.y * view.s - view.oy, view.hs);
    if (sx > w || sy > h) continue;
    Object.assign(out, { dot: i, x: at.x, y: at.y, side: dealt(key, tries, 4) & 1 ? 1 : -1 });
  }
  return out;
}
/** The road a spark has in one field. */
function leadSpark({ x: fromX, y: fromY, side, step }: Spark, field: Field, road: Float32Array): void {
  let [x, y] = [fromX, fromY];
  slopeAt(field, x, y);
  let st = Math.sqrt(slopeX * slopeX + slopeY * slopeY) || 1;
  let ux = (-slopeY / st) * side;
  let uy = (slopeX / st) * side;
  for (let k = 0; k <= SPARK.steps; k += 1) {
    road[2 * k] = x;
    road[2 * k + 1] = y;
    slopeAt(field, x, y);
    st = Math.sqrt(slopeX * slopeX + slopeY * slopeY) || 1;
    let vx = -slopeY / st;
    let vy = slopeX / st;
    if (vx * ux + vy * uy < 0) {
      vx = -vx;
      vy = -vy;
    }
    // Along the thread, and a little up onto its ridge; turning slowly.
    ux = ux * 0.75 + vx * 0.25 + (slopeX / st) * Math.min(0.12, st * 0.4);
    uy = uy * 0.75 + vy * 0.25 + (slopeY / st) * Math.min(0.12, st * 0.4);
    const len = Math.sqrt(ux * ux + uy * uy) || 1;
    ux /= len;
    uy /= len;
    x += ux * step;
    y += uy * step;
  }
}

function sparks(own: Spark[], pixels: Uint32Array, w: number, h: number, view: DarkView, cycle: Cycle, rails: RailState, field: Field, inks: Inks, ground: number, clock: number, sparkInk: (dot: number) => number): void {
  const count = Math.round((HOW.sparks * w * h) / HOW.area);
  const over = field.was === null ? 1 : shownTurn(field, field.since, rails.f) / 256;
  for (let j = 0; j < count; j += 1) {
    const t = clock / SPARK.life + j * 0.6180339;
    const key = dealt(j, Math.floor(t), cycle.n) >>> 1;
    let spark = own[j];
    if (spark === undefined || spark.key !== key || (spark.free && view.free !== true)) {
      const out = view.lasts === undefined ? rails.f : Math.max(OPENING.dust, rails.f - ((t - Math.floor(t)) * SPARK.life) / view.lasts);
      // (The zoom of then: at rest it goes with the spread, `sim.ts` RESTS.)
      const z = view.z * (spreadAt(rails.f) / spreadAt(out));
      own[j] = spark = makeSpark(key, cycle, out, SPARK.step / z ** 0.6, view, w, h);
    }
    if (spark.dot < 0) continue;
    if (spark.of !== field || spark.from !== field.was || spark.at !== field.bucket) {
      Object.assign(spark, { of: field, from: field.was, at: field.bucket });
      leadSpark(spark, field, spark.now);
      if (field.was !== null) leadSpark(spark, field.was, spark.was);
    }
    const { was, now } = spark;
    const roadAt = (n: number): number => (over === 1 ? now[n] : was[n] + (now[n] - was[n]) * over);
    const u = t - Math.floor(t);
    const go = u * u * (3 - 2 * u);
    for (let tail = 0; tail < SPARK.tail; tail += 1) {
      // Its road runs from its last point in to its first, the galaxy.
      const at = (1 - go) * SPARK.steps + tail * 0.35;
      if (at >= SPARK.steps || at < 0) continue;
      const k = Math.floor(at);
      const [x0, y0] = [roadAt(2 * k), roadAt(2 * k + 1)];
      const ux = x0 + (roadAt(2 * k + 2) - x0) * (at - k);
      const uy = y0 + (roadAt(2 * k + 3) - y0) * (at - k);
      const x = Math.floor(fold(ux * view.s - view.ox, view.ws));
      const y = Math.floor(fold(uy * view.s - view.oy, view.hs));
      if (x < 0 || x >= w || y < 0 || y >= h) continue;
      const i = y * w + x;
      if (pixels[i] !== 0 && mark[i] === 0) continue;
      const near = clamp01((go - 0.45) / 0.5);
      const ink = mix(inks.far[TONES - 1], sparkInk(spark.dot), near);
      const bright = Math.min(1, u * 6) * (1 - 0.3 * tail);
      pixels[i] = lifted(ground, ink, inks.cap * 0.36 * bright);
      mark[i] = 1;
      DREW.sparks += 1;
    }
  }
}

/* ---------------------------------------------------------------- the ending: everything drawn into one point, then black */

/** Shares of the cycle: where the last lights start to draw in, where they are one point, where the point goes out (about 69, 5 and 5 seconds of an hour's cycle). */
export const ENDING = { from: 0.978, point: 0.9972, out: 0.9986 };
let lastCells = new Int32Array(0);
let lastInks = new Uint32Array(0);
/** For a screen's cells: how the oblong is drawn round, when each sets out, its own luck in the turning, and its turn to come up out of the black (`drawRise`). */
let falling: { w: number; h: number; round: Float32Array; start: Float32Array; luck: Float32Array; rank: Float32Array } = { w: 0, h: 0, round: new Float32Array(0), start: new Float32Array(0), luck: new Float32Array(0), rank: new Float32Array(0) };
function fallingOn(w: number, h: number): void {
  if (falling.w === w && falling.h === h) return;
  falling = { w, h, round: new Float32Array(w * h), start: new Float32Array(w * h), luck: new Float32Array(w * h), rank: new Float32Array(w * h) };
  const [mx, my] = [w / 2, h / 2];
  for (let i = 0; i < w * h; i += 1) {
    const wide = (i % w) + 0.5 - mx;
    const tall = Math.floor(i / w) + 0.5 - my;
    const r = Math.sqrt(wide * wide + tall * tall) || 1;
    // Every point of one oblong ring goes onto one circle.
    falling.round[i] = (Math.max(Math.abs(wide) / mx, Math.abs(tall) / my) * my) / r - 1;
    falling.start[i] = 0.55 * (dealt(i, 5, 5) / 4294967296) + 0.06 * (r / mx);
    falling.luck[i] = dealt(i, 6, 6) / 4294967296 - 0.5;
    falling.rank[i] = dealt(i, 7, 7) / 4294967296;
  }
}
/** The fall, by how far along it a light is, in `STEPS`. */
const STEPS = 255;
const FALL = Float32Array.from({ length: STEPS + 1 }, (_, k) => (1 - (k / STEPS) ** 2) ** 1.6);
/** A turn's sine, in 1024ths of a whole one. */
const SINE = Float32Array.from({ length: 1024 }, (_, k) => Math.sin((k / 1024) * Math.PI * 2));
/** `a` taken `t` (0 to 256) of the way to `b`, quicker than `mix`. */
function toward(a: number, b: number, t: number): number {
  const rb = ((a & 0xff00ff) * (256 - t) + (b & 0xff00ff) * t) / 256;
  const g = ((a & 0xff00) * (256 - t) + (b & 0xff00) * t) / 256;
  return (0xff000000 | (rb & 0xff00ff) | (g & 0xff00)) >>> 0;
}
/** The zoom's last picture, as `sim.ts`'s `drawSmall` lays it: cells a unit of the universe (it repeats every `W` and `H` of them), the universe's point at the middle of the screen, and the clock (ms, for the held point's steps). */
export type SmallView = { s: number; cx: number; cy: number; clock: number };
/** The motes, at most (COSMOLOGY.md C3 said 4800; 1600 keeps the pinch inside its budget): beyond it, every second copy of a hole, or third... */
const MOTES = 1600;
/** How many colour bands the pinch's knot shows at most, and how fast the held point steps through the colours (ms a step). */
export const KNOT = { bands: 7, step: 500 };
/**
 * THE COLLAPSE'S COLOUR (Luke, 2026-12-12: "the moment it collapses is now multi coloured unlike blue in the gif, can it vary
 * and also sometimes be yellow or orange"): the pinch, its knot and the held point take one colour a cycle, dealt by the cycle
 * it falls into: blue as in the gif most often, yellow or orange sometimes, now and then every old hole's own colours (`many`),
 * by these weights. Every run of as many cycles as the weights add to holds each colour by its weight, in an order dealt by
 * the run, so the shares hold over any stretch and the same cycle is the same colour on every reader.
 */
export const COLLAPSE = { blue: 4, yellow: 2, orange: 2, many: 1 };
export type Collapse = keyof typeof COLLAPSE;
/** Each single colour as its deep ink and its pale one (a light keeps how bright it was, in that colour). */
const COLLAPSE_INKS: Record<Exclude<Collapse, 'many'>, readonly [DyeName, DyeName]> = { blue: ['royal-blue', 'light-blue'], yellow: ['daffodil', 'vellum'], orange: ['tangerine', 'coral'] };
/** The colour the collapse into `cycle` takes. */
export function collapseOf(cycle: { u: number; n: number }): Collapse {
  const run: Collapse[] = [];
  for (const name of Object.keys(COLLAPSE) as Collapse[]) for (let k = 0; k < COLLAPSE[name]; k += 1) run.push(name);
  const size = run.length;
  const block = Math.floor(cycle.n / size);
  for (let i = size - 1; i > 0; i -= 1) {
    const j = dealt(cycle.u, block, 0x5c0 + i) % (i + 1);
    [run[i], run[j]] = [run[j], run[i]];
  }
  return run[cycle.n - block * size];
}
/** A light in the collapse's one colour, by how bright it is (0 to 255): black to the deep ink, then to the pale one. */
function collapseRamp(palette: Palette, tint: Exclude<Collapse, 'many'>): Uint32Array {
  if (rampKept.palette === palette && rampKept.tint === tint) return rampKept.ramp;
  const [deep, pale] = COLLAPSE_INKS[tint].map((name) => dye(palette, name));
  const ramp = Uint32Array.from({ length: 256 }, (_, l) => (l < 128 ? toward(BLACK, deep, l * 2) : toward(deep, pale, (l - 128) * 2)));
  rampKept = { palette, tint, ramp };
  return ramp;
}
/**
 * The collapse's colour: one for the cycle (each light as bright as it was, in it; the motes and the knot in three of its shades), or every
 * old hole's own (`ramp` null). `full`: each old hole's ink in it, which the held point steps through, one every `KNOT.step` ms.
 */
export function collapseInks(next: (Cycle & HolePlaces) | null, palette: Palette): { holes: ReturnType<typeof placesOf> | null; ramp: Uint32Array | null; full: number[] } {
  if (next === null) return { holes: null, ramp: null, full: [] };
  const tint = collapseOf(next);
  const holes = placesOf(next);
  const ramp = tint === 'many' ? null : collapseRamp(palette, tint);
  return { holes, ramp, full: holes.inks.map((k, i) => (ramp === null ? dye(palette, INTENTS[k][0]) : ramp[[150, 200, 250][i % 3]])) };
}
let rampKept: { palette: Palette | null; tint: Collapse; ramp: Uint32Array } = { palette: null, tint: 'many', ramp: new Uint32Array(0) };
type Places = ReturnType<typeof placesOf>;
/** What falls: every lit cell of the zoom's picture, and every mote, into `lastCells` and `lastInks`; how many. */
function gatherLights(pixels: Uint32Array, w: number, h: number, ground: number, ramp: Uint32Array | null, full: number[], holes: Places | null, small: SmallView | null): number {
  const [mx, my] = [w / 2, h / 2];
  if (lastCells.length !== w * h) {
    lastCells = new Int32Array(w * h);
    lastInks = new Uint32Array(w * h);
  }
  let n = 0;
  const dim = luma(ground) + 10;
  for (let i = 0; i < pixels.length; i += 1) {
    const had = pixels[i];
    if (had === 0) continue;
    const bright = luma(had);
    if (bright < dim) continue;
    lastCells[n] = i;
    lastInks[n] = ramp === null ? had : ramp[bright > 255 ? 255 : bright | 0];
    n += 1;
  }
  // The old holes, each copy of each where the small universe shows it: a mote in its own colour.
  if (holes !== null && small !== null && small.s > 0) {
    const [tw, th] = [W * small.s, H * small.s];
    const copies = Math.ceil(w / tw + 1) * Math.ceil(h / th + 1);
    const every = Math.max(1, Math.ceil((holes.places.length * copies) / MOTES));
    for (let k = 0; k < holes.places.length; k += 1) {
      const x0 = fold(mx + (holes.places[k].x - small.cx) * small.s, tw);
      const y0 = fold(my + (holes.places[k].y - small.cy) * small.s, th);
      let copy = 0;
      for (let y = y0; y < h; y += th) {
        for (let x = x0; x < w; x += tw) {
          copy += 1;
          if (copy % every !== 0 || n >= lastCells.length) continue;
          lastCells[n] = Math.floor(y) * w + Math.floor(x);
          lastInks[n] = full[k];
          n += 1;
        }
      }
    }
  }
  return n;
}
/** THE BLACK ENDING's rise: the crunch's lights, each on the cell where it will set out, in its ink, and its turn to come up (its cell's own, 0 to 1). */
export type Rise = { cells: Int32Array; inks: Uint32Array; turns: Float32Array };
/** Those lights, from the zoom's picture as it is laid when the crunch begins. To be kept while nothing it is made of changes: making it costs that whole picture. */
export function riseOf(pixels: Uint32Array, w: number, h: number, palette: Palette, groundGiven: number, next: (Cycle & HolePlaces) | null, small: SmallView): Rise {
  const { holes, ramp, full } = collapseInks(next, palette);
  fallingOn(w, h);
  const n = gatherLights(pixels, w, h, groundGiven === 0 ? BLACK : groundGiven, ramp, full, holes, small);
  const cells = lastCells.slice(0, n);
  return { cells, inks: lastInks.slice(0, n), turns: Float32Array.from(cells, (i) => falling.rank[i]) };
}
/** The rise at `f`: a light's turn never changes, so they only ever come, few at first; all are there as the crunch begins, and that is its first picture. */
export function drawRise(pixels: Uint32Array, { cells, inks, turns }: Rise, f: number, groundGiven: number): void {
  const risen = risenAt(f, ENDING.from);
  pixels.fill(groundGiven === 0 ? BLACK : groundGiven);
  for (let k = 0; k < cells.length; k += 1) if (turns[k] < risen) pixels[cells[k]] = inks[k];
}
/**
 * THE PINCH (COSMOLOGY.md C3): the end of the cycle, over the zoom's last picture. What is lit, and every copy of every old hole
 * as a mote in its own colours, falls into the middle, turning; the middle is a hot knot banded in the colours that have come
 * in; then one point, which holds through the black, stepping through the holes' colours, until the bounce.
 */
export function drawEnding(pixels: Uint32Array, w: number, h: number, f: number, palette: Palette, groundGiven: number, next: (Cycle & HolePlaces) | null, still: boolean, small: SmallView | null = null): void {
  // The opening's picture is made through the last minutes of the zoom, a little a frame, so the turn costs nothing. Calm (SANDBOX
  // at x1000 crosses the zoom in a score of frames) makes it a frame's budget at a time, so its dispersal comes in colour too.
  if (next !== null) pourOf(next, still ? OPENING.late : OPENING.spare);
  // Reduced motion, or SANDBOX's time so fast that it would flash: no fall and no black, the zoom's picture until the new universe.
  if (still) return;
  if (f < ENDING.from) return;
  const { holes, ramp, full } = collapseInks(next, palette);
  const white = dye(palette, 'white');
  const [mx, my] = [w / 2, h / 2];
  const p = clamp01((f - ENDING.from) / (ENDING.point - ENDING.from));
  if (p >= 1) {
    // The held point: all of it, kept, in one. Its four round it step through the holes' colours.
    pixels.fill(BLACK);
    const at = Math.floor(my) * w + Math.floor(mx);
    pixels[at] = white;
    const ink = full.length === 0 ? white : full[Math.floor((small?.clock ?? 0) / KNOT.step) % full.length];
    for (const i of [at - 1, at + 1, at - w, at + w]) if (i >= 0 && i < pixels.length) pixels[i] = ink;
    return;
  }
  const ground = groundGiven === 0 ? BLACK : groundGiven;
  const floor = mix(ground, BLACK, ease(p * 1.15));
  fallingOn(w, h);
  const n = gatherLights(pixels, w, h, ground, ramp, full, holes, small);
  pixels.fill(floor);
  const into = ease(p * 1.5);
  // How much a light turns, by how far out it is.
  const wound = Float32Array.from({ length: Math.ceil(mx + my) + 1 }, (_, r) => (1.5 * Math.log(1 + mx / (r + 24)) * 1024) / (Math.PI * 2));
  // Each keeps its own colour almost all the way in: paler from 0.8 of the way, white at the last.
  const much = new Int32Array(STEPS + 1);
  for (let k = 0; k <= STEPS; k += 1) {
    const q = k / STEPS;
    much[k] = Math.round(256 * (q < 0.8 ? 0 : q < 0.95 ? 0.5 * ((q - 0.8) / 0.15) : 0.5 + 0.4 * ((q - 0.95) / 0.05)));
  }
  let arrived = 0;
  for (let k = 0; k < n; k += 1) {
    const i = lastCells[k];
    const x0 = i % w;
    const wide = x0 + 0.5 - mx;
    const tall = (i - x0) / w + 0.5 - my;
    const round = 1 + into * falling.round[i];
    const dx = wide * round;
    const dy = tall * round;
    const r = Math.sqrt(wide * wide + tall * tall);
    // Each sets out at its own moment and falls faster as it nears; the nearer, the more it turns.
    const start = falling.start[i];
    const gone = (p - start) / (0.985 - start);
    if (gone >= 1) arrived += 1;
    const luck = (3 * 1024 * falling.luck[i]) / (Math.PI * 2);
    for (let tail = gone <= 0 ? 0 : n > 30_000 ? 2 : 3; tail >= 0; tail -= 1) {
      const at = gone - tail * 0.014;
      const q = at < 0 ? 0 : at > 1 ? 1 : at;
      const step = (q * STEPS) | 0;
      const fall = FALL[step];
      const turn = (q * (wound[(r * fall) | 0] + luck * q)) | 0;
      const c = SINE[(turn + 256) & 1023];
      const s = SINE[turn & 1023];
      const x = Math.floor(mx + (dx * c - dy * s) * fall);
      const y = Math.floor(my + (dx * s + dy * c) * fall);
      if (x < 0 || x >= w || y < 0 || y >= h) continue;
      const ink = much[step] === 0 ? lastInks[k] : toward(lastInks[k], white, much[step]);
      pixels[y * w + x] = tail === 0 ? ink : toward(floor, ink, 141 - 38 * tail);
    }
  }
  // The knot at the middle: a white core, a band for each colour come in, turning, brighter and tighter; at the last one point.
  if (p > 0.3) {
    const share = n === 0 ? 0 : arrived / n;
    const size = Math.max(0.8, (2 + 7 * ease(share)) * ease((p - 0.3) / 0.2) * (1 - ease((p - 0.9) / 0.1)));
    const bands = Math.min(KNOT.bands, full.length, Math.max(1, Math.round(share * KNOT.bands)));
    const turnBy = Math.floor((small?.clock ?? 0) / KNOT.step);
    const core = Math.max(0.8, size * 0.3);
    for (let y = Math.floor(my - size - 1); y <= my + size + 1; y += 1) {
      for (let x = Math.floor(mx - size - 1); x <= mx + size + 1; x += 1) {
        if (x < 0 || y < 0 || x >= w || y >= h) continue;
        const d = Math.sqrt((x + 0.5 - mx) ** 2 + (y + 0.5 - my) ** 2);
        if (d <= core) pixels[y * w + x] = white;
        else if (d <= size && full.length > 0 && (d < size * 0.6 || (x + y) % 2 === 0)) {
          const band = Math.floor(((d - core) / Math.max(1, size - core)) * bands);
          pixels[y * w + x] = full[(band + turnBy) % full.length];
        }
      }
    }
  }
}

/* ---------------------------------------------------------------- the opening: the old holes come through, pulse, and dissolve */

/**
 * Shares of the cycle (COSMOLOGY.md C4; at the default hour): the flight out of the point (to 0:14), the infant universe, the
 * dispersal's pour (from 1:12), its fullest (3:00), gone into the unseen (4:48); where the far light and the sparks start to come
 * (from `dust`, over `comes`); when the web it shows is. The rings' beat in ms (one ring every 2.75 s, at every speed). Then the
 * ms a frame its making may take: ahead of time, and for a page opened part way through it; and the frames a bloom takes to
 * give way to it once made (`HANDOVER`: frames, not the clock, so a page paused or scrubbed there still finishes it).
 */
export const OPENING = { flight: 0.004, pour: 0.02, full: 0.05, gone: 0.08, dust: 0.05, comes: 0.03, web: 0.5, rings: 2750, spare: 1.5, late: 10, handover: 36 };
/**
 * MOMENTUM (Luke, 2026-12-23: "at the end of the start when the rainbow blobs are swirling and they just stop, i think they should carry a little more
 * momentum"): nothing in the opening stops dead. What flew out goes on the way it went, slower and slower, as something heavy does in a thick liquid: what is
 * left of its way falls as (1 + m)^-3 (`m`: today's own clock of the flight, so it sets out as fast as ever), and the pour goes on creeping to the end. By
 * `OPENING.full` all of it has come to where it always stood: what the soup takes over does not move by a cell. One switch (on since 2026-12-23: Luke, "Yes, both"; off: as it was); none of it with motion off.
 */
export const COAST = { on: true as boolean, /** The last of it runs out over this. */ out: [0.03, 0.05] as const, /** The least of a turn (radians) the sky is worked out again for: a quarter of a cell. */ step: 0.001 };
/** How much of its way what flies out has still to go at share `f`, `lead` (0 to 1) how far out its place is. */
export function coastLeft(f: number, lead: number): number {
  if (f >= COAST.out[1]) return 0;
  const m = Math.max(0, (1.2 * f) / OPENING.flight - 0.2 * lead);
  return (1 + m) ** -3 * (1 - ease((f - COAST.out[0]) / (COAST.out[1] - COAST.out[0])));
}
/** Where a knot is with `left` of its way to go: `openingKnot`'s own turning path, in no steps. */
export function coastKnot(dx: number, dy: number, mx: number, my: number, left: number): [number, number] {
  const fall = (1 - left * left) ** 1.6;
  const turn = left * 1.5 * Math.log(1 + mx / (Math.sqrt(dx * dx + dy * dy) * fall + 24));
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  return [mx + (dx * c - dy * s) * fall, my + (dx * s + dy * c) * fall];
}
let coasted = { key: '', at: new Int32Array(0) };
/** Which square of the pour each cell shows while all of it still turns (null: it has come to rest): the knots' own way run back, on a net of every eighth cell, straight between. */
function coastSquares(view: DarkView, w: number, h: number, f: number): Int32Array | null {
  const left = Math.round(coastLeft(f, 0) / COAST.step) * COAST.step;
  if (left <= 0) return null;
  const key = `${left} ${w} ${h} ${view.s} ${view.cx} ${view.cy}`;
  if (coasted.key === key) return coasted.at;
  if (coasted.at.length !== w * h) coasted = { key: '', at: new Int32Array(w * h) };
  const { at } = coasted;
  const m = left ** (-1 / 3) - 1;
  const [mx, my] = [w / 2, h / 2];
  const wide = (w >> 3) + 2;
  const tall = (h >> 3) + 2;
  const [toX, toY] = [new Float32Array(wide * tall), new Float32Array(wide * tall)];
  for (let j = 0, n = 0; j < tall; j += 1) for (let i = 0; i < wide; i += 1, n += 1) {
    const dx = i * 8 + 0.5 - mx;
    const dy = j * 8 + 0.5 - my;
    const now = Math.sqrt(dx * dx + dy * dy);
    // (How far along it is goes by how far out its place is, found from where it is in a few steps.)
    let [out, q, fall] = [now, 0, 1];
    for (let k = 0; k < 3; k += 1) {
      q = (1 + Math.max(0, m - 0.2 * Math.min(1, out / mx))) ** -3;
      fall = Math.max(0.05, (1 - q * q) ** 1.6);
      out = now / fall;
    }
    const turn = q * 1.5 * Math.log(1 + mx / (now + 24));
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    // (So many times round that nothing is under nought.)
    toX[n] = ((view.cx + ((dx * c + dy * s) / fall) / view.s) / W + 64) * PW;
    toY[n] = ((view.cy + ((dy * c - dx * s) / fall) / view.s) / H + 64) * PH;
  }
  for (let y = 0, c = 0; y < h; y += 1) {
    const v = (y & 7) / 8;
    for (let i = 0, a = (y >> 3) * wide; i * 8 < w; i += 1, a += 1) {
      const b = a + wide;
      let gx = toX[a] + (toX[b] - toX[a]) * v;
      let gy = toY[a] + (toY[b] - toY[a]) * v;
      const perX = (toX[a + 1] + (toX[b + 1] - toX[a + 1]) * v - gx) / 8;
      const perY = (toY[a + 1] + (toY[b + 1] - toY[a + 1]) * v - gy) / 8;
      for (const till = Math.min(c + 8, (y + 1) * w); c < till; c += 1) {
        at[c] = ((gy | 0) % PH) * PW + ((gx | 0) % PW);
        gx += perX;
        gy += perY;
      }
    }
  }
  coasted.key = key;
  return at;
}
export const PW = 768;
export const PH = 384;
/** Where the light comes from, whose colours each has, which place each square's light is from, how far along it comes (in squares), how bright the web is there. */
export type Pour = { places: { x: number; y: number }[]; inks: number[]; owner: Uint8Array; other: Uint8Array; blend: Uint8Array; far: Float32Array; level: Float32Array };
const POURS = new WeakMap<object, { pour: Pour | null; making: Generator<void, Pour> }>();
type DyeName = Parameters<typeof dye>[1];
/** Each vault's own colours, full, bright, palest: no two alike near each other. Their dark is all one deep blue, so together they are one sky. */
const INTENTS: readonly (readonly [DyeName, DyeName, DyeName])[] = [
  ['royal-blue', 'light-blue', 'white'],
  ['brilliant-pink', 'candy', 'white'],
  ['emerald', 'mint', 'vellum'],
  ['tangerine', 'daffodil', 'vellum'],
  ['rose', 'salmon', 'sepia-paper'],
  ['orchid', 'carnation', 'white'],
  ['mint', 'moon-ink', 'white'],
  ['lime', 'flavine', 'vellum'],
  ['light-red', 'coral', 'sepia-paper'],
  ['light-blue', 'moon-ink', 'white'],
  ['coral', 'candy', 'white'],
];

/** One 1-2-1 blur each way over the grid, round both ways, `b` to work in. */
function blurOnce(a: Float32Array, b: Float32Array): void {
  for (let y = 0; y < PH; y += 1) {
    const r = y * PW;
    for (let x = 1; x < PW - 1; x += 1) b[r + x] = (a[r + x - 1] + 2 * a[r + x] + a[r + x + 1]) / 4;
    b[r] = (a[r + PW - 1] + 2 * a[r] + a[r + 1]) / 4;
    b[r + PW - 1] = (a[r + PW - 2] + 2 * a[r + PW - 1] + a[r]) / 4;
  }
  for (let y = 0; y < PH; y += 1) {
    const u = ((y + PH - 1) % PH) * PW;
    const r = y * PW;
    const d = ((y + 1) % PH) * PW;
    for (let x = 0; x < PW; x += 1) a[r + x] = (b[u + x] + 2 * b[r + x] + b[d + x]) / 4;
  }
}

/** Smooth noise round a circle from a table of its values, 0 to 1; `turn` 0 to 1. */
function roundNoise(table: Float32Array, turn: number): number {
  const bins = table.length;
  const at = (turn >= 1 ? turn - 1 : turn) * bins;
  const k = Math.floor(at);
  const t = ease(at - k);
  const a = table[k % bins];
  return a + (table[(k + 1) % bins] - a) * t;
}
const ringOfLuck = (seed: number, bins: number): Float32Array => Float32Array.from({ length: bins }, (_, k) => (dealt(seed, k, bins) & 4095) / 4095);

/** Smooth noise over the grid in patches, 0 to 1 (it goes round, both ways). */
type Patches = { cols: number; rows: number; at: Float32Array };
function patchesOf(size: number, seed: number): Patches {
  const cols = Math.round(PW / size);
  const rows = Math.round(PH / size);
  return { cols, rows, at: Float32Array.from({ length: cols * rows }, (_, i) => (dealt(i % cols, Math.floor(i / cols), seed) & 4095) / 4095) };
}
function patch(p: Patches, x: number, y: number): number {
  const gx = (x / PW) * p.cols;
  const gy = (y / PH) * p.rows;
  const ix = Math.floor(gx);
  const iy = Math.floor(gy);
  const tx = ease(gx - ix);
  const ty = ease(gy - iy);
  const c = (ix + 1) % p.cols;
  const up = (iy % p.rows) * p.cols;
  const down = ((iy + 1) % p.rows) * p.cols;
  const a = p.at[up + (ix % p.cols)] + (p.at[up + c] - p.at[up + (ix % p.cols)]) * tx;
  const b = p.at[down + (ix % p.cols)] + (p.at[down + c] - p.at[down + (ix % p.cols)]) * tx;
  return a + (b - a) * ty;
}

/** A cycle's opening, its making moved on by at most `ms`: null until it is made. */
export function pourOf(cycle: Cycle & HolePlaces, ms: number): Pour | null {
  let kept = POURS.get(cycle);
  if (kept === undefined) POURS.set(cycle, (kept = { pour: null, making: pouring(cycle) }));
  const until = performance.now() + ms;
  while (kept.pour === null) {
    const made = kept.making.next();
    if (made.done === true) kept.pour = made.value;
    else if (performance.now() >= until) break;
  }
  return kept.pour;
}

const PLACES = new WeakMap<object, { places: { x: number; y: number }[]; inks: number[] }>();
/**
 * Where the old holes come through (`oldHolesOf`'s own order) and each one's colours (an index into `INTENTS`): dealt at once,
 * so the pinch, the flight and a bloom have them before the pour is made, and a hole goes in the colour it comes out.
 */
export function placesOf(cycle: Cycle & HolePlaces): { places: { x: number; y: number }[]; inks: number[] } {
  const kept = PLACES.get(cycle);
  if (kept !== undefined) return kept;
  const places = oldHolesOf(cycle.n, cycle.spread, cycle.holes).map((hole) => ({ x: hole.qx, y: hole.qy }));
  const near = (a: { x: number; y: number }, b: { x: number; y: number }): number => {
    const dx = Math.abs(a.x - b.x);
    const dy = Math.abs(a.y - b.y);
    return Math.min(dx, W - dx) ** 2 + Math.min(dy, H - dy) ** 2;
  };
  // The colours: each takes the ones whose like is farthest off.
  const inks: number[] = [];
  for (let k = 0; k < places.length; k += 1) {
    let best = 0;
    let bestAt = -1;
    for (let c = 0; c < INTENTS.length; c += 1) {
      let off = 9 + (dealt(k, c, cycle.n) & 255) / 256;
      for (let j = 0; j < k; j += 1) if (inks[j] === c) off = Math.min(off, near(places[k], places[j]));
      if (off > bestAt) {
        best = c;
        bestAt = off;
      }
    }
    inks.push(best);
  }
  const out = { places, inks };
  PLACES.set(cycle, out);
  return out;
}

function* pouring(cycle: Cycle & HolePlaces): Generator<void, Pour> {
  const { places, inks } = placesOf(cycle);
  yield;
  // The web this universe will grow into, drawn in the light of its own opening: the dust where it will lie at `OPENING.web`,
  // a slice of it at a time (a moment it is not at yet, so that each slice is placed).
  const later = newState(cycle);
  const SLICES = 24;
  for (let part = 0; part < SLICES; part += 1) {
    later.f = 0;
    later.t = -1;
    advance(cycle, later, OPENING.web, { part, parts: SLICES });
    yield;
  }
  const raw = new Float32Array(PW * PH);
  for (let i = 0; i < cycle.goo.n; i += 1) raw[Math.min(PH - 1, ((later.gooY[i] * PH) / H) | 0) * PW + Math.min(PW - 1, ((later.gooX[i] * PW) / W) | 0)] += 1;
  const work = new Float32Array(PW * PH);
  yield;
  for (let pass = 0; pass < 4; pass += 1) {
    blurOnce(raw, work);
    yield;
  }
  const wide = raw.slice();
  for (let pass = 0; pass < 24; pass += 1) {
    blurOnce(wide, work);
    yield;
  }
  const even = cycle.goo.n / (PW * PH);
  const pour: Pour = { places, inks, owner: new Uint8Array(PW * PH), other: new Uint8Array(PW * PH), blend: new Uint8Array(PW * PH), far: new Float32Array(PW * PH), level: new Float32Array(PW * PH) };
  const n = places.length;
  if (n === 0) return pour;
  const atX = Float64Array.from(places, (p) => p.x * PW);
  const atY = Float64Array.from(places, (p) => (p.y / H) * PH);
  const size = Float64Array.from(places, (_, k) => 0.85 + (dealt(k, 9, cycle.n) & 255) / 850);
  const few = places.map((_, k) => ringOfLuck(k + 1, 19));
  const many = places.map((_, k) => ringOfLuck(k + 101, 47));
  const [bigX, smallX, bigY, smallY] = [patchesOf(64, 1), patchesOf(24, 2), patchesOf(64, 3), patchesOf(24, 4)];
  for (let y = 0; y < PH; y += 1) {
    for (let x = 0; x < PW; x += 1) {
      const i = y * PW + x;
      const level = (1 - Math.exp((-0.62 * (0.68 * raw[i] + 0.32 * wide[i])) / even)) ** 1.6;
      // Seen a little off where it is, so that no border between two lights is a straight line.
      let close = Infinity;
      for (let k = 0; k < n; k += 1) {
        let dx = Math.abs(x + 0.5 - atX[k]);
        let dy = Math.abs(y + 0.5 - atY[k]);
        if (dx > PW / 2) dx = PW - dx;
        if (dy > PH / 2) dy = PH - dy;
        const d2 = dx * dx + dy * dy;
        if (d2 < close) close = d2;
      }
      const off = ease((Math.sqrt(close) - 8) / 44);
      const wx = x + 0.5 + off * (34 * (patch(bigX, x, y) - 0.5) + 18 * (patch(smallX, x, y) - 0.5));
      const wy = y + 0.5 + off * (34 * (patch(bigY, x, y) - 0.5) + 18 * (patch(smallY, x, y) - 0.5));
      let best = Infinity;
      let second = Infinity;
      let who = 0;
      let also = 0;
      for (let k = 0; k < n; k += 1) {
        let dx = Math.abs(wx - atX[k]);
        let dy = Math.abs(wy - atY[k]);
        if (dx > PW / 2) dx = Math.abs(PW - dx);
        if (dy > PH / 2) dy = Math.abs(PH - dy);
        const d = Math.sqrt(dx * dx + dy * dy) * size[k];
        if (d < best) {
          second = best;
          also = who;
          best = d;
          who = k;
        } else if (d < second) {
          second = d;
          also = k;
        }
      }
      const bx = fold(x + 0.5 - atX[who] + PW / 2, PW) - PW / 2;
      const by = fold(y + 0.5 - atY[who] + PH / 2, PH) - PH / 2;
      const d = Math.sqrt(bx * bx + by * by);
      const turn = Math.atan2(by, bx) / (Math.PI * 2) + 0.5;
      const ray = 0.6 * roundNoise(few[who], turn) + 0.4 * roundNoise(many[who], turn);
      pour.owner[i] = who;
      pour.other[i] = also;
      pour.blend[i] = Math.round(127 * (1 - ease((second - best) / 46)));
      // It runs out along the threads faster than into the voids, and in rays.
      pour.far[i] = d * (1.3 - 0.6 * level) * (1 + (0.4 - 0.8 * ray) * ease(d / 60));
      pour.level[i] = Math.min(1, level * (0.78 + 0.5 * ray * Math.exp(-d / 70)));
    }
    if (y % 2 === 1) yield;
  }
  return pour;
}

const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
let acrossAt = new Int32Array(0);
/** Each cell of the screen's own: its luck, and what its place in the dither and its luck add to its step. */
let luckOf = new Uint32Array(0);
let ditherOf = new Float32Array(0);

/** Where on the screen a place of the universe is (the opening's places do not move: the new universe has not stirred yet). */
function screenOf(x: number, y: number, view: DarkView, w: number, h: number): [number, number] {
  return [fold(x * view.s - view.ox + view.ws / 2 - w / 2, view.ws) - view.ws / 2 + w / 2, fold(y * view.s - view.oy + view.hs / 2 - h / 2, view.hs) - view.hs / 2 + h / 2];
}

/** Which step of its inks each cell of a bloom has reached this frame (where the pour is not made yet). */
let bloomStep = new Uint8Array(0);
/** The frame as it was before the opening, and the bloom drawn over it, while a bloom hands over to the pour. */
let handBefore = new Uint32Array(0);
let handBloom = new Uint32Array(0);
/**
 * Luke, 2026-12-12 (on main, WATCH THE CYCLE at ten minutes a cycle): "the open moment ... kind of expands from the corners
 * and glitches visually a bit". A page that never passed the turn (WATCH from the open moment; a page opened in it) has no
 * picture made: main showed the bare floor (black with THEME off), then the whole pour at once, already far out. Now the round
 * bloom holds until it is made, and then gives way to it cell by scattered cell over `OPENING.handover` frames, never all at
 * once. Per cycle: whether a bloom was shown, and the frames drawn since the pour was first there after it.
 */
/**
 * The borders between two places' colours: as they were (`blur` off), or scattered a few cells either side so that none is a
 * straight line (on). Luke chooses (coordinator, 2026-12-12: "a dithered blend across the borders between close places").
 */
export const SEAMS = { blur: false };
const HANDOVER = new WeakMap<object, { bloomed: boolean; since: number }>();

const ONCE: readonly number[] = [0];
const ROUND: readonly number[] = [0, -1, 1];
/** A plain round bloom of each place's inks by straight distance (the pour not made yet), so that it is never colourless. `pour`: made, and its own distances are gone by (`view.round`); `glows`: how much of its light each place has. */
function drawBloom(pixels: Uint32Array, w: number, h: number, view: DarkView, places: { x: number; y: number }[], ramp: Uint32Array, lit: Float32Array, spread: number, floor: number, coastF = 1, pour: Pour | null = null, glows: Float32Array | null = null): void {
  const reach = lit.length;
  for (let i = 0; i < pixels.length; i += 1) if (pixels[i] === 0) pixels[i] = floor;
  if (bloomStep.length !== w * h) bloomStep = new Uint8Array(w * h);
  else bloomStep.fill(0);
  const per = (view.s * W) / PW;
  const out = Math.min(260, spread * 4 * per + 6);
  const beside = view.round !== undefined ? ROUND : ONCE;
  for (let k = 0; k < places.length; k += 1) for (const i of beside) for (const j of beside) {
    const glow = glows === null ? 1 : glows[k];
    if (glow <= 0) continue;
    let [px, py] = screenOf(places[k].x, places[k].y, view, w, h);
    if (coastF < COAST.out[1]) [px, py] = coastKnot(px - w / 2, py - h / 2, w / 2, h / 2, coastLeft(coastF, Math.min(1, (2 * Math.hypot(px - w / 2, py - h / 2)) / w)));
    // (The pour's square under the place, and whose it is.)
    const [gx, gy] = [fold(places[k].x / W, 1) * PW, fold(places[k].y / H, 1) * PH];
    const who = pour === null ? -1 : pour.places.findIndex((p) => p.x === places[k].x && p.y === places[k].y);
    px += i * view.ws;
    py += j * view.hs;
    if (px < -out || px > w + out || py < -out || py > h + out) continue;
    for (let cy = Math.max(0, Math.floor(py - out)); cy <= Math.min(h - 1, Math.ceil(py + out)); cy += 1) {
      const row = pour === null ? 0 : ((Math.floor(gy + (cy + 0.5 - py) / per) + PH) % PH) * PW;
      for (let cx = Math.max(0, Math.floor(px - out)); cx <= Math.min(w - 1, Math.ceil(px + out)); cx += 1) {
        let d = 0;
        if (pour === null) d = Math.sqrt((cx + 0.5 - px) ** 2 + (cy + 0.5 - py) ** 2) / per;
        else {
          const g = row + (((gx + (cx + 0.5 - px) / per + PW) | 0) % PW);
          if (pour.owner[g] !== who) continue;
          d = pour.far[g];
        }
        const v = lit[d < reach ? d | 0 : reach - 1];
        const n = v * glow * 4 + ditherOf[cy * w + cx];
        const step = n < 1 ? 0 : n > 4 ? 4 : n | 0;
        const c = cy * w + cx;
        if (step === 0 || step <= bloomStep[c]) continue;
        bloomStep[c] = step;
        pixels[c] = ramp[k * 5 + step];
      }
    }
  }
}

/**
 * THE BOUNCE, THE INFANT UNIVERSE and THE DISPERSAL (COSMOLOGY.md C3's flight out and C4), over the new universe's first faint
 * matter: the old holes burst out of the point to their places, each a bright knot of its own colours; in place, each is a
 * pulsing area, a pale heart with rings of light running out of it, swelling as it begins to dissolve; at the dispersal they
 * pour out along the threads this universe will grow, their hearts fading into their colour; then the colour thins, the voids
 * first and the knots last, into the unseen. No black anywhere: an old hole is the goo it is turning into. `ground`: the floor
 * (with THEME off the gif's nigrosine), `rest`: what the floor goes to as the colour thins. `clock`: ms, the rings' beat.
 * `calm` (reduced motion, SANDBOX too fast to follow): no flight, the rings held still. Nothing from `OPENING.gone` on.
 */
/**
 * THE BOUNCE's motion (Luke, 2026-12-13: "yes but make sure they arent moving backwards after overshooting that would look odd"):
 * every curve only ever goes forward, so nothing overshoots its place and settles back.
 * `openingHead`: how far along its own path a knot is (0 the point, 1 its place) at `flight` (0 to 1) when it is `lead` (0 the nearest
 * to the middle, 1 the farthest) of the way out: it leaves at speed and slows into its place (an ease out, 1 - (1 - m)^3, the
 * cubic: three times the average speed at the start, none at the place, and no overshoot), the near ones leading and the far
 * ones following a fifth of the flight later (m runs 1.2 times as fast, less 0.2 of the knot's lead).
 */
export function openingHead(flight: number, lead: number): number {
  const m = clamp01(flight * 1.2 - 0.2 * lead);
  const r = 1 - m;
  return 1 - r * r * r;
}
/**
 * The pale flash of the floor: 0.25 at the burst, easing away (today's own smooth curve, so the backdrop darkens on today's clock
 * whatever the knots do) and gone, exactly 0, at `OPENING_FLASH_END` of the flight (1: the flight's end, 14.4 s); never a floor left
 * over, never a step. Nothing of it is left once the flight is over, so the infant minute and everything after it are today's, to the pixel.
 */
export const OPENING_FLASH_END = 1;
export function openingFlash(flight: number): number {
  return 0.25 * (1 - ease(clamp01(flight / OPENING_FLASH_END)));
}
/** How wide (6 to 13 squares) a pulsing area has swelled over the infant minute: today's own clock (the stages after the flight keep it). */
export function openingSwell(infant: number): number {
  return 6 + 7 * ease(infant);
}
/**
 * How much of its own pulsing area's light a knot has when it is `head` of the way to its place: none until 0.8, then growing, a
 * smooth S, to all of it as it arrives (so the flight's last frame is the infant minute's first, with no pop of light at the hand-over).
 */
export function openingGlow(head: number): number {
  const g = clamp01((head - 0.8) / 0.2);
  return g * g * (3 - 2 * g);
}
/** How much of the new universe's first faint matter is shown at `flight`: none until 0.6, then coming in over the rest (a smooth S) to all of it as the flight ends. */
export function openingMatter(flight: number): number {
  const g = clamp01((flight - 0.6) / 0.4);
  return g * g * (3 - 2 * g);
}
/**
 * A knot whose place is off the picture leaves it cleanly: within `OPENING_EDGE` cells of the frame's edge it dwindles to nothing
 * (1 well inside, 0 at the edge itself), never sliced off at full size. `dist`: its cells from the nearest edge.
 */
export const OPENING_EDGE = 12;
export function openingEdge(dist: number): number {
  const g = clamp01(dist / OPENING_EDGE);
  return g * g * (3 - 2 * g);
}
/** Where a knot is on the picture when it is `u` of the way along its turning path (0 the middle, 1 its place), its place `dx`, `dy` from the middle (`mx`, `my`). */
export function openingKnot(dx: number, dy: number, mx: number, my: number, u: number): [number, number] {
  const q = 1 - u;
  const fall = FALL[(q * STEPS) | 0];
  const turn = q * 1.5 * Math.log(1 + mx / (Math.sqrt(dx * dx + dy * dy) * fall + 24));
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  return [mx + (dx * c - dy * s) * fall, my + (dx * s + dy * c) * fall];
}
/** How much of itself a knot shows: 1 for one whose place is on the picture, and for one whose place is off it, dwindling to 0 at the edge ('openingEdge' of its head's cells from the edge). */
export function openingFade(px: number, py: number, w: number, h: number, head: number): number {
  if (px >= 0 && py >= 0 && px < w && py < h) return 1;
  const [hx, hy] = openingKnot(px - w / 2, py - h / 2, w / 2, h / 2, head);
  return openingEdge(Math.min(hx, hy, w - 1 - hx, h - 1 - hy));
}
/** Each place's inks: none, then its four, the palest its heart. */
export function openingRamp(inks: readonly number[], palette: Palette, ground: number): Uint32Array {
  const deep = dye(palette, 'royal-blue');
  const ramp = new Uint32Array(inks.length * 5);
  for (let k = 0; k < inks.length; k += 1) {
    const [fullInk, bright, pale] = INTENTS[inks[k]];
    const own = dye(palette, fullInk);
    ramp[k * 5 + 1] = mix(ground, mix(deep, own, 0.3), 0.5);
    ramp[k * 5 + 2] = mix(deep, own, 0.62);
    ramp[k * 5 + 3] = mix(own, dye(palette, bright), 0.45);
    ramp[k * 5 + 4] = mix(dye(palette, bright), dye(palette, pale), 0.6);
  }
  return ramp;
}
/** How bright an area is by the squares from its middle: its own light and rings (`lit`), what the pour adds along the threads (`lift`), the pour's bright front by the squares behind it (`rims`). */
export function openingLight(infant: number, t: number, thin: number, flow: number, reach: number): { lit: Float32Array; lift: Float32Array; rims: Float32Array } {
  const spread = openingSwell(infant);
  const heat = 1.05 * (1 - ease(t / 0.55)) + 0.3 * (1 - thin);
  const heart = (1 + 0.25 * Math.sin(flow * 5)) * (1 - ease(t / 0.6)) * (1 - thin);
  const lit = new Float32Array(reach);
  const lift = new Float32Array(reach);
  const rims = new Float32Array(reach);
  const power = ease(t / 0.3) * (1 - 0.25 * thin);
  for (let d = 0; d < reach; d += 1) {
    lit[d] = heat * Math.exp(-d / spread) * (1 + 0.35 * Math.sin(d * 0.6 - flow * 5) * Math.exp(-d / 30)) + (d < 5 ? 1.1 * heart : 0);
    const wave = Math.sin(d * 0.085 - flow);
    lift[d] = power * (1.02 + 0.16 * (wave > 0.4 ? wave - 0.4 : 0) * (1 - thin));
    rims[d] = Math.exp(-d / 12) * (1 - ease(t / 0.9));
  }
  return { lit, lift, rims };
}
/** How far the pour has run out along the threads, in squares. */
export const openingFront = (t: number, calm: boolean): number => 210 * (1 - (COAST.on && !calm ? (1 - t) ** 2.6 : (1 - clamp01(t / 0.62)) ** 2.4)) * clamp01(t * 60);
function drawOpening(pixels: Uint32Array, w: number, h: number, view: DarkView, cycle: Cycle & HolePlaces, rails: RailState, palette: Palette, ground: number, rest: number, clock: number, calm: boolean): number {
  const f = rails.f;
  const pour = pourOf(cycle, OPENING.late);
  const { places, inks } = placesOf(cycle);
  const flight = calm ? 1 : clamp01(f / OPENING.flight);
  const infant = clamp01((f - OPENING.flight) / (OPENING.pour - OPENING.flight));
  const t = clamp01((f - OPENING.pour) / (OPENING.full - OPENING.pour));
  // (With the soup its colours do not thin: they turn into it, `soup.ts`.)
  const thin = soupHas(cycle) ? 0 : clamp01((f - OPENING.full) / (OPENING.gone - OPENING.full));
  const white = dye(palette, 'white');
  const deep = dye(palette, 'royal-blue');
  // The floor flashes pale at the burst, cools to a deep blue, to the ground through the infant minute, to what lies behind as it thins.
  const dusk = mix(ground, deep, 0.35);
  const floor = mix(flight < 1 ? dusk : mix(mix(dusk, ground, ease(infant)), rest, ease(thin)), white, openingFlash(flight)); // calm: flight 1, so no wash
  const ramp = openingRamp(inks, palette, ground);
  if (luckOf.length !== w * h) {
    luckOf = new Uint32Array(w * h);
    ditherOf = new Float32Array(w * h);
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const luck = dealt(x, y, 11);
        luckOf[y * w + x] = luck;
        ditherOf[y * w + x] = 0.62 * ((BAYER4[((y & 3) << 2) | (x & 3)] + 0.5) / 16) + 0.38 * (((luck >>> 12) & 4095) / 4096) - 0.12;
      }
    }
  }
  // The rings' beat by the clock (one every `RINGS_MS`), so that it pulses at every speed; calm, held still.
  const flow = calm ? 0 : ((clock / OPENING.rings) * Math.PI * 2) / 5;
  const beat = Math.sin(flow * 5);
  // MOMENTUM: the moment it goes by (1: at rest).
  const coastF = COAST.on && !calm ? f : 1;
  const [mx, my] = [w / 2, h / 2];

  // (`Round`: the picture without its places, and where each of them is.)
  const { round } = view;
  if (round !== undefined && t < 0.25) {
    keepBare(round, pixels);
    const { bare } = round;
    const mf = openingMatter(flight);
    if (mf <= 0) bare.fill(floor);
    else for (let c = 0; c < bare.length; c += 1) if (bare[c] === 0 || (mf < 1 && ((luckOf[c] >>> 20) & 4095) / 4096 >= mf)) bare[c] = floor;
    round.hold = 1 - ease(t / 0.25);
    const per = (view.s * W) / PW;
    const wide = openingSwell(infant) * per;
    round.places = places.map((place, id) => {
      const [px, py] = screenOf(place.x, place.y, view, w, h);
      const [dx, dy] = [px - mx, py - my];
      const lead = Math.min(1, Math.hypot(dx, dy) / mx);
      const head = openingHead(flight, lead);
      const at = (back: number): [number, number] => (coastF < 1 ? coastKnot(dx, dy, mx, my, Math.min(1, coastLeft(f, Math.min(1, (2 * Math.hypot(dx, dy)) / w)) + back)) : openingKnot(dx, dy, mx, my, clamp01(head - back)));
      const [x, y] = at(0);
      // (On its way, its streak too.)
      const [tx, ty] = flight < 1 ? at(3 * (0.03 + 0.07 * (1 - head) ** 2)) : [x, y];
      return { id: 1000 + id, x, y, r: wide / 2, ring: wide, reach: Math.max(Math.min(260, wide * 4 + 6 + 36 * per * ease(t)), Math.hypot(tx - x, ty - y) + 4) };
    });
  }

  // The pulsing areas (the infant minute's picture); `glows` (per place, 0 to 1) only while the flight's last knots arrive: a preview of its first frame, no state kept.
  const areas = (glows: Float32Array | null): void => {
    // Each area: the light round its heart, rings running outward on the beat, swelling as the infant minute goes (6 to 13
    // squares), its heart the palest ink while it lasts; the heat going as it pours.
    const reach = 512;
    const spread = openingSwell(infant);
    const heart = (1 + 0.25 * beat) * (1 - ease(t / 0.6)) * (1 - thin);
    const { lit, lift, rims } = openingLight(infant, t, thin, flow, reach);
    // The bloom's own light: it keeps its colour, widening, while the pour would be pouring, and thins with it (the strip, 2026-12-12:
    // on the pour's falling heat a page scrubbed to 02:30 showed the bloom all but gone).
    const bloomSpread = spread + 9 * ease(t);
    const bloomLit = new Float32Array(reach);
    for (let d = 0; d < reach; d += 1) bloomLit[d] = (1.35 - 0.35 * ease(t)) * (1 - ease(thin)) * Math.exp(-d / bloomSpread) * (1 + 0.35 * Math.sin(d * 0.6 - flow * 5) * Math.exp(-d / 30)) + (d < 5 ? 1.1 * heart : 0);
    const over = new Uint32Array(ramp.length);
    for (let k = 0; k < ramp.length; k += 1) over[k] = k % 5 === 0 ? 0 : k % 5 < 3 ? mix(ramp[k], white, 0.35 * (1 - thin)) : ramp[k];

    // Not made yet (a page opened in the middle of it, or WATCH THE CYCLE from the bounce): the bloom; once made, the bloom gives
    // way to it over `OPENING.handover` frames, scattered cell by cell (never the whole picture in one frame).
    let hand = HANDOVER.get(cycle);
    if (hand === undefined && glows === null) HANDOVER.set(cycle, (hand = { bloomed: false, since: -1 }));
    // (Laid again beside itself, `view.round`: turning about its middle as one sheet the pour would not meet itself at the edges. So until it runs, each place
    // comes in whole, by the pour's own distances; then the hand-over as ever.)
    const apart = view.round !== undefined && coastF < OPENING.pour;
    if (pour === null || pour.places.length === 0 || apart) {
      const [by, own] = apart && pour !== null && pour.places.length > 0 ? [pour, lit] : [null, bloomLit];
      if (glows !== null && view.round !== undefined) {
        drawBloom(pixels, w, h, view, places, ramp, own, bloomSpread, floor, coastF, by, glows);
        return;
      }
      if (glows !== null) {
        // The flight's preview, the pour not made: each place's plain bloom at its own glow (nothing of the hand-over touched).
        for (let k = 0; k < places.length; k += 1) {
          if (glows[k] <= 0) continue;
          const scaled = bloomLit.map((v) => v * glows[k]);
          drawBloom(pixels, w, h, view, [places[k]], ramp.subarray(k * 5, k * 5 + 5), scaled, bloomSpread, floor, coastF);
        }
        return;
      }
      if (hand !== undefined) hand.bloomed = true;
      drawBloom(pixels, w, h, view, places, ramp, own, bloomSpread, floor, coastF, by);
      return;
    }
    // The hand-over's frames count only after the flight (a scrub back into the flight must not spend them).
    if (glows === null && hand !== undefined && hand.bloomed && hand.since < OPENING.handover) hand.since += 1;
    const arrive = glows !== null || hand === undefined || hand.since < 0 ? 1 : clamp01(hand.since / OPENING.handover);
    if (arrive < 1) {
      if (handBefore.length !== w * h) [handBefore, handBloom] = [new Uint32Array(w * h), new Uint32Array(w * h)];
      handBefore.set(pixels);
      drawBloom(pixels, w, h, view, places, ramp, bloomLit, bloomSpread, floor, coastF);
      handBloom.set(pixels);
      pixels.set(handBefore);
    }

    if (acrossAt.length !== w) acrossAt = new Int32Array(w);
    for (let x = 0; x < w; x += 1) acrossAt[x] = Math.floor(fold((view.cx + (x + 0.5 - w / 2) / view.s) / W, 1) * PW) % PW;
    // SEAMS.blur (for Luke to choose, off as it was): the borders between places scattered over about three cells either side.
    const blurred = SEAMS.blur;
    const jitter = Math.max(0.5, PW / (view.s * W));
    const front = openingFront(t, calm);
    const turned = coastF < 1 ? coastSquares(view, w, h, f) : null;
    for (let y = 0; y < h; y += 1) {
      const across = Math.floor(fold((view.cy + (y + 0.5 - h / 2) / view.s) / H, 1) * PH) % PH;
      const row = across * PW;
      for (let x = 0; x < w; x += 1) {
        const c = y * w + x;
        let g = turned === null ? row + acrossAt[x] : turned[c];
        if (blurred && pour.blend[g] > 0) {
          // Near a border between two places, looked up a few cells off, by this cell's own luck: a scatter, not a line.
          const own = luckOf[c];
          const gx = Math.round((g % PW) + (((own >>> 8) & 7) - 3.5) * jitter);
          const gy = Math.round(Math.floor(g / PW) + (((own >>> 12) & 7) - 3.5) * jitter);
          g = (((gy % PH) + PH) % PH) * PW + (((gx % PW) + PW) % PW);
        }
        const far = pour.far[g];
        const had = pixels[c];
        const luck = luckOf[c];
        // Whose ink: near a border, by its own luck, the other place's.
        const whose = ((luck >>> 24) & 255) < pour.blend[g] ? pour.other[g] : pour.owner[g];
        // The flight's preview: a square is shown only once the glow of the place whose ink it is has come up to its own luck.
        if (glows !== null && ((luck >>> 4) & 4095) / 4096 >= glows[whose]) continue;
        const level = pour.level[g];
        // Thinning: the voids first, then along the threads, the knots last, each point in its own time. Nothing winds back.
        if (thin > 0 && 0.5 * ((luck & 4095) / 4096) + 0.5 * level < thin * 1.02) {
          if (had === 0) pixels[c] = floor;
          continue;
        }
        const d = far < reach ? far | 0 : reach - 1;
        const age = t <= 0 ? -1 : front - far;
        let v = lit[d];
        if (age >= 0) {
          const rim = age < reach ? rims[age | 0] : 0;
          const edge = age < 16 ? age / 16 : 1;
          v += edge * (level * lift[d] + rim * (0.16 + 0.5 * level));
        }
        const n = v * 4 + ditherOf[c];
        const step = n < 1 ? 0 : n > 4 ? 4 : n | 0;
        if (step === 0) {
          if (had === 0) pixels[c] = floor;
          continue;
        }
        pixels[c] = had !== 0 ? over[whose * 5 + step] : ramp[whose * 5 + step];
      }
    }
    if (arrive < 1) for (let c = 0; c < pixels.length; c += 1) if (((luckOf[c] >>> 4) & 4095) / 4096 >= arrive) pixels[c] = handBloom[c];
  };

  if (flight < 1) {
    // THE BOUNCE: out of the point, along the turning paths the pinch went in by, run backwards; each a knot of its own colours.
    // The new universe's first faint matter, which the infant minute's first frame has all over the floor, comes in speck by speck over the
    // flight's last part (openingMatter) instead of all at once as the flight ends; nothing of it earlier.
    const mf = openingMatter(flight);
    for (let i = 0; i < pixels.length; i += 1) if (mf <= 0 || pixels[i] === 0 || ((luckOf[i] >>> 20) & 4095) / 4096 >= mf) pixels[i] = 0;
    const heads = new Float32Array(places.length);
    const shown = places.map((p) => screenOf(p.x, p.y, view, w, h));
    for (let k = 0; k < places.length; k += 1) {
      const [dx, dy] = [shown[k][0] - mx, shown[k][1] - my];
      heads[k] = openingHead(flight, Math.min(1, Math.hypot(dx, dy) / mx));
    }
    // The light of each pulsing area comes up as its knot arrives (the last flight frame is the infant minute's first, with no pop):
    // the infant minute's own picture, drawn in preview, each square of it shown by its place's glow.
    const glows = heads.map(openingGlow);
    if (glows.some((g) => g > 0)) areas(glows);
    for (let i = 0; i < pixels.length; i += 1) if (pixels[i] === 0) pixels[i] = floor;
    for (let k = 0; k < places.length; k += 1) {
      const [px, py] = shown[k];
      const [dx, dy] = [px - mx, py - my];
      // The near ones lead and the far ones follow; each leaves fast and slows into its place from one side only, its streak
      // long while it is fast and short as it slows.
      const head = heads[k];
      const lead = Math.min(1, Math.hypot(dx, dy) / mx);
      // (MOMENTUM: it is still on its way as the flight ends, so its streak draws in and goes into its area's light, never out at a stroke.)
      const goes = coastF < 1 ? 1 - ease((flight - 0.72) / 0.28) : 1;
      if (goes <= 0) continue;
      const gap = 0.03 + 0.07 * (1 - head) ** 2;
      // A knot whose place is off the picture dwindles to nothing as it nears the edge (its whole streak with it), not sliced off at full size.
      const fade = openingFade(px, py, w, h, head);
      if (fade <= 0) continue;
      for (let tail = 3; tail >= 0; tail -= 1) {
        const u = clamp01(head - tail * gap * goes);
        const [x, y] = coastF < 1 ? coastKnot(dx, dy, mx, my, Math.min(1, coastLeft(f, lead) + tail * gap * goes)) : openingKnot(dx, dy, mx, my, u);
        const beside = view.round !== undefined ? ROUND : ONCE;
        const size = goes * fade * (tail > 0 ? 0.8 : (1.2 + 1.6 * u) * (1 + 0.2 * beat));
        for (const i of beside) for (const j of beside) for (let cy = Math.floor(y + j * view.hs - size); cy <= y + j * view.hs + size; cy += 1) {
          for (let cx = Math.floor(x + i * view.ws - size); cx <= x + i * view.ws + size; cx += 1) {
            if (cx < 0 || cy < 0 || cx >= w || cy >= h) continue;
            const d = Math.sqrt((cx + 0.5 - x - i * view.ws) ** 2 + (cy + 0.5 - y - j * view.hs) ** 2);
            if (d > size) continue;
            pixels[cy * w + cx] = ramp[k * 5 + (tail > 0 ? 2 : d < size * 0.5 ? 4 : 3)];
          }
        }
      }
    }
    return floor;
  }
  areas(null);
  return floor;
}

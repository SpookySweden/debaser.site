import { spreadAt, WIDTH } from './cosmology';
import { centreAt, drawnOut, fallen, MASS, massAt, massEdge, massFar, massSide } from './drawing-in';
import { fallTo, FELL, flowAt } from './ending';
import { H, W, type Cycle, type RailState, type Ripples } from './rails';

/**
 * THE DRAWING OUT, where everything stands (the law: `drawing-in.ts`, `MASS`; how it looks: `mass-draw.ts`). Places are drawn out, things are not:
 * the rails go on as they always were, on the map as it stands at the turn, and `massPlace` says where each of those places is drawn at `f`. It is
 * read by every picture of the map, by what is pointed at and by what is clicked and gone to, from the turn to POINT B: they are all handed the
 * rails as `seenRails` lays them, `flat` (no way round any more: `sheet.ts`), with the true ones kept in `raw`.
 *
 * The map keeps the scale it has at the turn. It is followed by its middle, until the edge of the dark stands `VIEW.from` of its width in from its near
 * side; from then on the view goes along with a part of the edge's way only, so the dark GROWS in the picture, up to `VIEW.to`: as far as the whole way
 * into it (`BAND_OUT`, `mass-holes.ts`) still fits beside it, in the resting view as in the whole one. One place for the edge, the same for every view.
 *
 * Pure: no clock, no random, nothing drawn, and nothing read as the file loads.
 */

/** How far in from the map's near side the edge stands on the picture (widths of the map), as it has come `out[0]` and `out[1]` far; and how gently the view goes over to that (widths: about 5 seconds of an hour). */
export const VIEW = { from: 0.28, to: 0.425, out: [1.5, 3.25], eases: 0.05 };

/** What the middle of the picture is over, `t` after the turn: how far off where the fall goes to. The farther of the two, and no corner where they meet. */
export function massMiddle(t: number): number {
  const edge = massEdge(t);
  const u = Math.min(1, Math.max(0, (edge - VIEW.out[0]) / (VIEW.out[1] - VIEW.out[0])));
  const own = fallen(MASS.far, t);
  const with_ = edge + 0.5 - (VIEW.from + (VIEW.to - VIEW.from) * u);
  const near = Math.max(0, 1 - Math.abs(own - with_) / VIEW.eases);
  return Math.max(own, with_) + (VIEW.eases / 4) * near * near;
}

/** Where place (`x`, `y`) of cycle `cycle`'s map is drawn at `f`: on the map's own measure, its middle at the middle. The place itself outside the drawing out. */
export function massPlace(cycle: Ripples, x: number, y: number, f: number): { x: number; y: number } {
  // (THE ONE CENTRE: where it has fallen to. The rails have that already; this is for a place that was asked for by itself.)
  const centre = centreAt(cycle, f);
  if (centre !== null) {
    fallTo(flowAt(f), centre.x, centre.y, x, y);
    return { x: FELL.x - W * Math.floor(FELL.x / W), y: FELL.y - H * Math.floor(FELL.y / H) };
  }
  if (!massAt(cycle.n, f)) return { x, y };
  const side = massSide(cycle);
  const X = massFar(side, x);
  const t = f - WIDTH.turn;
  const { along, across } = drawnOut(X, t);
  return { x: W / 2 + side * (along - massMiddle(t)), y: H / 2 + (y - H / 2) * across };
}

/** How much further apart the map's places are drawn than at POINT B (`spreadAt`): from the turn on what it is then, for the map draws itself in no more. */
export const mapSpread = (n: number, f: number): number => spreadAt(massAt(n, f) ? WIDTH.turn - 1e-9 : f);

/** The rails as they are drawn: every place through `massPlace`, a sheet and no round, the true ones in `raw`. */
export type SeenRails = RailState & { flat?: boolean; raw?: RailState };
/** The rails the universe goes by, whichever it is handed. */
export const trueRails = (rails: SeenRails): RailState => rails.raw ?? rails;

/** One set of drawn places: `stale` till somebody asks for them. */
type Places = { x: Float32Array; y: Float32Array; stale: boolean };
/** What `seenRails` last made of a set of rails: the galaxies' places, and by what they are worked out. */
const SEEN = new WeakMap<object, { side: 1 | -1; t: number; middle: number; matter: Places }>();
/** Places (`fromX`, `fromY`) as they are drawn `t` after the turn, `from` up to `to`, into `x` and `y` from `into` on. */
function drawnTo({ side, t, middle }: { side: 1 | -1; t: number; middle: number }, fromX: Float32Array, fromY: Float32Array, x: Float32Array, y: Float32Array, from: number, to: number, into = from): void {
  for (let i = from; i < to; i += 1) {
    const X = massFar(side, fromX[i]);
    const r = fallen(X, t);
    x[into + i - from] = W / 2 + side * (r - middle);
    y[into + i - from] = H / 2 + ((fromY[i] - H / 2) * r) / X;
  }
}
/**
 * Cycle `cycle`'s rails as they are drawn now; themselves outside the drawing out. (`kept`: the ones handed out before, whose arrays are used again.) The galaxies' places are worked out only once somebody reads them (`matterX`, `matterY`): the ending's own
 * picture goes by the true ones, so in most pictures nobody does. For one or two of them: `seenAt`.
 */
export function seenRails(cycle: Pick<Cycle, 'u' | 'n'>, raw: RailState, kept: SeenRails): SeenRails {
  if (!massAt(cycle.n, raw.f)) return raw;
  let out = kept;
  if (kept.raw !== raw) {
    const matter: Places = { x: new Float32Array(raw.matterX.length), y: new Float32Array(raw.matterY.length), stale: true };
    const now = { side: massSide(cycle), t: 0, middle: 0, matter };
    const read = (which: 'x' | 'y') => (): Float32Array => {
      if (matter.stale) drawnTo(now, raw.matterX, raw.matterY, matter.x, matter.y, 0, matter.x.length);
      matter.stale = false;
      return matter[which];
    };
    out = { ...raw, holeX: new Float32Array(raw.holeX.length), holeY: new Float32Array(raw.holeY.length) };
    Object.defineProperties(out, { matterX: { get: read('x'), enumerable: true, configurable: true }, matterY: { get: read('y'), enumerable: true, configurable: true } });
    SEEN.set(out, now);
  }
  const now = SEEN.get(out) as NonNullable<ReturnType<typeof SEEN.get>>;
  const { holeX, holeY } = out;
  const { matterX: _x, matterY: _y, ...rest } = raw;
  void _x;
  void _y;
  Object.assign(out, rest, { holeX, holeY, flat: true, raw });
  now.t = raw.f - WIDTH.turn;
  now.middle = massMiddle(now.t);
  now.matter.stale = true;
  drawnTo(now, raw.holeX, raw.holeY, holeX, holeY, 0, holeX.length);
  return out;
}
const ONE = { x: new Float32Array(1), y: new Float32Array(1) };
/** Where galaxy `i` is drawn, the same as `matterX` and `matterY` of it, without all the others. */
export function seenAt(rails: SeenRails, i: number): { x: number; y: number } {
  const now = SEEN.get(rails);
  if (now === undefined || !now.matter.stale || rails.raw === undefined) return { x: rails.matterX[i], y: rails.matterY[i] };
  drawnTo(now, rails.raw.matterX, rails.raw.matterY, ONE.x, ONE.y, i, i + 1, 0);
  return { x: ONE.x[0], y: ONE.y[0] };
}

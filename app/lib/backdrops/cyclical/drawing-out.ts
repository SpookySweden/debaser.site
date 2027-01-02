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

/** Cycle `cycle`'s rails as they are drawn now; themselves outside the drawing out. (`kept`: the ones handed out before, whose arrays are used again.) */
export function seenRails(cycle: Pick<Cycle, 'u' | 'n'>, raw: RailState, kept: SeenRails): SeenRails {
  if (!massAt(cycle.n, raw.f)) return raw;
  const out: SeenRails = kept.raw === raw ? kept : { ...raw, matterX: new Float32Array(raw.matterX.length), matterY: new Float32Array(raw.matterY.length), holeX: new Float32Array(raw.holeX.length), holeY: new Float32Array(raw.holeY.length) };
  const { matterX, matterY, holeX, holeY } = out;
  Object.assign(out, raw, { matterX, matterY, holeX, holeY, flat: true, raw });
  const side = massSide(cycle);
  const t = raw.f - WIDTH.turn;
  const middle = massMiddle(t);
  for (const [fromX, fromY, toX, toY] of [[raw.matterX, raw.matterY, matterX, matterY], [raw.holeX, raw.holeY, holeX, holeY]]) {
    for (let i = 0; i < fromX.length; i += 1) {
      const X = massFar(side, fromX[i]);
      const r = fallen(X, t);
      toX[i] = W / 2 + side * (r - middle);
      toY[i] = H / 2 + ((fromY[i] - H / 2) * r) / X;
    }
  }
  return out;
}

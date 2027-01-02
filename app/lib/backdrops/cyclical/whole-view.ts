/**
 * THE WHOLE (`whole-words.ts`), the camera. ONE CAMERA from the whole map to the shape and back: everything goes by `k` alone, how many times larger the view is than the map as it stands on the screen (its logarithm: 0 is the map).
 * At 0 the map's own sheet lies cell on cell where the chart has it. Places are in map widths, counted from the middle of the map. Pure: the same `k`, the same picture.
 */
export const VIEW = {
  /** How many map widths the window is high where the whole stands in it: the body is about 1.8 across. */
  high: 2.06,
  /** How far off one stands: so many times the window's height. */
  lens: 2.4,
  /** By these times the map's width: the body's depth is all in; the map's own picture has gone over into the web; the web is all there; the hand may turn it freely. */
  deep: 1.6, map: 1.9, web: 1.45, free: 1.7,
  /** The layer that shows first beside the map, before and behind it (map widths). */
  thin: 0.03,
  /** How it hangs if no hand has turned it. */
  turn: 0.42, tip: 0.24,
  /** A roll of the wheel, as everywhere in OMEGA. */
  notch: Math.log(1 / 0.8),
};
const clamp = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
export const ease = (t: number): number => clamp(t) * clamp(t) * (3 - 2 * clamp(t));
const by = (k: number, times: number): number => ease(k / Math.log(times));

/** Where the chart stands: the place of the window's middle on the map (map widths, from the map's middle), and how many cells a map is wide. */
export type Chart = { x: number; y: number; per: number };
export type Pose = { k: number; turn: number; tip: number };
export const newPose = (): Pose => ({ k: 0, turn: 0, tip: 0 });

/** The shape's `k`: all of it in the window. */
export const farOf = (per: number, h: number): number => Math.max(Math.log(VIEW.map), Math.log((per * VIEW.high) / h));
export const freeAt = (k: number): number => by(k, VIEW.free);
/** How much of the map's own picture there is still; of the web; and of the web's depth. */
export const mapAt = (k: number): number => 1 - by(k, VIEW.map);
export const webAt = (k: number): number => by(k, VIEW.web);
/** How far before and behind the map's sheet the web shows (map widths; over 1.5: all of it). */
export const layerAt = (k: number): number => VIEW.thin * (2 / VIEW.thin) ** by(k, VIEW.deep);

export type Free = { mid: number; high: number };
/** What the painter needs: a place `p` stands `d = far + (p - at)·ahead` before the eye, and `per * far / d` cells to a map width across. */
export type Eye = { /** What one looks at, in depth too (0: the map's own sheet). */ at: readonly [number, number, number]; cosTurn: number; sinTurn: number; cosTip: number; sinTip: number; far: number; per: number };
/** `free`: what the bars right across the window leave of its height: the shape hangs in the middle of that, and fills it. */
/** TAMED: how much of the universe's growing one sees (1: all of it). By its true width the young one was a third of its widest: too small a thing to be read. */
const SEEN_GROW = 0.5;
/** `wide`: how wide the universe is at this moment against its widest (`widthAt`): the map is always fitted to the window, whatever it measures; from outside one sees it grow, and draw in again. */
export function eyeOf(chart: Chart, pose: Pose, h: number, free: Free = { mid: h / 2, high: h }, wide = 1, off: readonly [number, number] = [0, 0]): Eye {
  const far = farOf(chart.per, free.high);
  const t = ease((pose.k / far - 0.3) / 0.7);
  const per = chart.per * Math.exp(-pose.k) * (1 + (wide ** SEEN_GROW - 1) * t);
  const turn = pose.turn + VIEW.turn * t;
  const tip = Math.max(-1.45, Math.min(1.45, pose.tip + VIEW.tip * t));
  // (What one looks at goes from the window's own middle to the body's, over the whole of the way: so one hardly feels that the map lies to one side of it.)
  const left = 1 - ease(pose.k / far);
  return { at: [chart.x * left + off[0] * (1 - left), chart.y * left + (off[1] + (h / 2 - free.mid) / per) * (1 - left), 0], cosTurn: Math.cos(turn), sinTurn: Math.sin(turn), cosTip: Math.cos(tip), sinTip: Math.sin(tip), far: (VIEW.lens * h) / per, per };
}
/** The hand's own turning on the way in: less and less of it, and none at the map. */
export function rolledIn(pose: Pose, k: number): Pose {
  const share = pose.k <= 0 ? 0 : freeIn(k) / Math.max(1e-9, freeIn(pose.k));
  // (Several times round is the same as none.)
  const turn = pose.turn - 2 * Math.PI * Math.round(pose.turn / (2 * Math.PI));
  return { k, turn: turn * share, tip: pose.tip * share };
}
const freeIn = (k: number): number => ease(k / 1.1);
/** Turned by the hand (radians). */
export function turned(pose: Pose, turn: number, tip: number): Pose {
  const free = freeAt(pose.k);
  return { ...pose, turn: pose.turn + turn * free, tip: Math.max(-1.45 - VIEW.tip, Math.min(1.45 - VIEW.tip, pose.tip + tip * free)) };
}

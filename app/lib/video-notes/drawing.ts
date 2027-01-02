import { fitShape } from '../watch/video-shape';

/**
 * What one draws on a stopped picture: a few thick lines, measured in parts of the picture (0 to 1), so that they lie on the same
 * things at any size of the player. Pure but for `paint`, which draws them and nothing of its own.
 */

/** The three inks, by their dyes: the same in every theme, as what was drawn in yellow stays yellow. */
export const INKS = [
  { name: 'YELLOW', dye: '--dye-daffodil' },
  { name: 'PINK', dye: '--dye-brilliant-pink' },
  { name: 'GREEN', dye: '--dye-emerald' },
] as const;

/** `points`: x and y in turn. */
export type Stroke = { ink: number; points: number[] };
/** `shape`: how wide the picture is for how tall, so that it is found in a player of any shape. */
export type Drawing = { shape: number; strokes: Stroke[] };

/** How thick a line is, in parts of the picture's width. */
const THICK = 0.014;
/** A point nearer than this to the last one tells nothing new. */
const NEAR = 0.003;
/** A stroke and a drawing of more points than these are cut short: a hand does not come near it. */
const MOST_POINTS = 2000;

const part = (value: number) => Math.round(Math.min(1, Math.max(0, value)) * 10000) / 10000;

/** One more point on a stroke, or the same stroke where the hand has hardly moved. */
export function withPoint(stroke: Stroke, x: number, y: number): Stroke {
  const { points } = stroke;
  const [px, py] = [part(x), part(y)];
  if (points.length >= 2 * MOST_POINTS) return stroke;
  if (points.length >= 2 && Math.hypot(px - points[points.length - 2], py - points[points.length - 1]) < NEAR) return stroke;
  return { ...stroke, points: [...points, px, py] };
}

/** What the browser kept as a drawing, or nothing. */
export function readDrawing(value: unknown): Drawing | undefined {
  const { shape, strokes } = (value ?? {}) as Partial<Drawing>;
  if (typeof shape !== 'number' || !(shape > 0) || !Array.isArray(strokes)) return undefined;
  const good = strokes.filter((each) => Array.isArray(each?.points) && each.points.length >= 2 && each.points.every(Number.isFinite) && each.ink in INKS);
  return good.length === 0 ? undefined : { shape, strokes: good };
}

/** Draws strokes into the picture as it lies in a space this big. `colours`: the inks as colours. */
export function paint(context: CanvasRenderingContext2D, width: number, height: number, { shape, strokes }: Drawing, colours: readonly string[]): void {
  const picture = fitShape(width, height, shape);
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.lineWidth = Math.max(2, picture.w * THICK);
  for (const { ink, points } of strokes) {
    const x = (n: number) => picture.left + points[2 * n] * picture.w;
    const y = (n: number) => picture.top + points[2 * n + 1] * picture.h;
    const last = points.length / 2 - 1;
    context.strokeStyle = colours[ink];
    context.beginPath();
    context.moveTo(x(0), y(0));
    // Through the middle between each two points, so that a hand's curve is a curve.
    for (let n = 1; n < last; n += 1) context.quadraticCurveTo(x(n), y(n), (x(n) + x(n + 1)) / 2, (y(n) + y(n + 1)) / 2);
    context.lineTo(x(last), y(last));
    context.stroke();
  }
}

/** A clock that has gone on by no more than this has run there: an outside player speaks about once a second, at double speed too. */
const RUN_SECONDS = 3;
/** After a jump the first word comes as late as this. */
const LANDED_SECONDS = 1.5;

/** Whether a clock that said `before` and now says `now` has come over this second: by running over it, or by a jump onto it. */
export function cameOver(before: number | null, now: number, second: number): boolean {
  const ran = before !== null && now >= before && now - before <= RUN_SECONDS;
  return second <= now && second > (ran ? before : now - LANDED_SECONDS);
}

import { CAST, type LifeView } from './life-cast';
import { fallenAt } from './life-dark';
import { lightAt, seenAt } from './life-look';
import { eyeAt } from './web-paint';
import { ease } from './web-ripples';

/**
 * THE LIFE OF THE SHAPE, THE WAY INTO THE LAST LIGHT. The drawing is a map round a place. Round the centre the last place is spread over the whole outer side, so whoever goes in anywhere goes in there: that is why every way leads to
 * the same place, seen from another side.
 *
 * ONE NUMBER, `z`, says how near the eye is AND where the drawing's middle lies: 0 outside, 1 in the last place. First the eye alone comes nearer, till it is within the lit shell: it must be in before anything else happens, for once the
 * dark is on every side of the last place it lies between that place and anyone outside. Then the middle moves from the centre round to the far point, on the side one came in by, and the rest closes behind. Each picture on the way is
 * a true map of the same whole; out again is the same way back.
 */
export const WAY = { /** The eye is in by here; the middle begins to move here, and has come round by there. */ into: 0.46, moves: 0.27, round: 0.96, /** In the last place the eye stands so far from its middle (of what is left, so it is never in the dark). */ stand: 0.86, lens: 0.95, /** The light in there beside outside, thin cloth's, and how far one sees. */ light: 0.42, mist: 0.1, haze: 1.2, /** And of the points a picture may have so many: each covers more, and costs more. */ share: 0.66 };
export function wayIn(z: number, minute: number, turn: number, tip: number): LifeView {
  const { edge } = fallenAt(minute);
  const seen = seenAt(minute);
  const left = Math.PI - edge;
  // (A radian of the drawing is one here: the picture is the same however large the whole is taken.)
  const outside = (CAST.far * seen.round) / (seen.size * CAST.lens * (9 / 16) * CAST.far);
  const slide = Math.PI * ease((z - WAY.moves) / (WAY.round - WAY.moves));
  const t = ease(z / WAY.into);
  const off = Math.exp(Math.log(outside - Math.PI) * (1 - t) + Math.log(WAY.stand * left) * t);
  const over = ease((z - 0.22) / 0.4);
  const { ahead } = eyeAt([0, 0, 0], 0, turn, tip, 1);
  const go = (a: number, b: number): number => a + (b - a) * over;
  return { minute, turn, tip, per: 1, from: Math.PI - slide + off, slide, way: [-ahead[0], -ahead[1], -ahead[2]], lens: go(CAST.lens, WAY.lens), light: go(1, WAY.light / lightAt(minute)), share: go(1, WAY.share), mist: go(CAST.mist, WAY.mist), haze: go(CAST.haze, WAY.haze) };
}

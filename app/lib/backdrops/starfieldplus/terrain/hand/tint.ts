/**
 * THE HAND, one land at every height: what he made is smaller than one sample of the picture from high enough up, and has to grow in there and not appear. So where
 * a sample is less than half covered it shows a TINT first: a kind of ground whose colour lies between what was there and what is.
 *
 * Nothing goes from there to gone in one level. A sample shows a thing whole from half of it (WHOLE): the four places round it hold two whole places' worth or more,
 * so one level up, where four places are one, some sample has an eighth of it at least, and from an eighth (TINT) it shows the tint.
 */
import { BIOME, isSea } from '../biome';

export const WHOLE = 0.499;
export const TINT = 0.1249;

const { SHELF, SEA_ICE, SAND, GRASS, SAVANNA, HOT_DESERT, COLD_DESERT, FOREST, BOREAL, JUNGLE, WETLAND, TUNDRA, ICE, SNOW, ROCK, BASALT, LAVA, ASH, METAL, REGOLITH, MARE, DUNES, SALT } = BIOME;
const PALE: ReadonlySet<number> = new Set([SEA_ICE, SAND, SAVANNA, HOT_DESERT, ICE, SNOW, DUNES, SALT, REGOLITH]);
const DEEP_GREEN: ReadonlySet<number> = new Set([FOREST, BOREAL, JUNGLE, WETLAND]);
const DARK: ReadonlySet<number> = new Set([ROCK, BASALT, ASH, METAL, MARE]);

/** The kind between ground that was `was` and what lies there now (measured on three worlds' own inks: of the kinds there are, the one that parts the way most evenly). */
function halfWay(was: number, now: number): number {
  const water = isSea(was) && was !== SEA_ICE;
  const pale = PALE.has(was);
  const green = DEEP_GREEN.has(was);
  switch (now) {
    case SHELF:
      // (Ash in a wood gives a lake a thin violet rim from above, as today's rivers have a brown one. Wet ground and the other greens were tried: the lake comes in late by them, and at three quarters of its strength at once.)
      return pale || was === TUNDRA ? COLD_DESERT : green || was === BASALT ? ASH : TUNDRA;
    case SEA_ICE:
    case SNOW:
    case SALT:
      return was === GRASS ? SAVANNA : was === SAVANNA || was === COLD_DESERT ? SAND : pale ? ICE : COLD_DESERT;
    case SAND:
      return was === GRASS || was === COLD_DESERT || was === HOT_DESERT ? SAVANNA : water || was === TUNDRA || was === ROCK || was === ASH ? COLD_DESERT : pale ? HOT_DESERT : TUNDRA;
    case ROCK:
    case ASH:
    case BASALT:
      return DARK.has(was) ? now : was === WETLAND || was === TUNDRA ? (now === ROCK ? ASH : ROCK) : green ? WETLAND : pale && now !== BASALT ? COLD_DESERT : TUNDRA;
    case LAVA:
      return green ? ROCK : TUNDRA;
    case GRASS:
      return green ? (was === JUNGLE ? FOREST : was === FOREST ? JUNGLE : FOREST) : pale ? SAVANNA : water ? WETLAND : TUNDRA;
    case FOREST:
    case BOREAL:
      return was === GRASS ? JUNGLE : DARK.has(was) || green || water ? WETLAND : TUNDRA;
    default:
      return was === GRASS ? SAVANNA : green ? ROCK : TUNDRA;
  }
}
const KINDS = 64;
const TABLE = Uint8Array.from({ length: KINDS * KINDS }, (_, n) => {
  const [was, now] = [n >> 6, n & 63];
  const half = halfWay(was, now);
  // (Where the two are as good as one colour, the thing itself.)
  return half === was ? now : half;
});
export const tintOf = (was: number, now: number): number => TABLE[(was << 6) | now];

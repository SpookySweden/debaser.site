/**
 * COMET TAILS. In the dark a comet is a dot of dirty ice. Where its sun warms it past `SMOKES_AT` kelvin the ice turns to vapour, and the sun's
 * wind blows that straight away from it: so there is no tail far out, it grows as the comet falls in, and it points away from the sun, ahead of
 * the comet when that is on its way out again. The gas glows light blue by itself (`GAS`), where the ice and ash of the comet only give back a little light.
 * The dust that goes off with it is heavier: the light pushes it out less, and it stays behind the comet on its way round, so its tail is shorter, yellowish
 * (`DUST`: sunlight given back) and bent back along the path. Round the head itself stands a small bright cloud. Nothing else decides it: the temperature is the one the worlds have (`variety.ts` `warmthAt`).
 */
export const COMET_TAILS = { on: true };

/** Water ice in space begins to go over into vapour quickly enough to be seen at about this warmth (round our Sun: some three times as far out as the Earth). */
export const SMOKES_AT = 150;
/** The light above what the ice can radiate away, in the light it gets at `SMOKES_AT`, at which the comet gives off half of the most it can. */
const HALF_AT = 6;
/** The longest tail, in the comet's distance from its sun. */
const LONGEST = 0.6;
/** The gas's tail is so many dots, the dust's so many, the head's cloud so many; the gas's is so wide at its end, in its length. */
const GAS_DOTS = 24;
const DUST_DOTS = 18;
const HEAD_DOTS = 7;
export const TAIL_DOTS = GAS_DOTS + DUST_DOTS + HEAD_DOTS;
/** How far out the dust gets, and how far behind, in the comet's distance from its sun. */
const DUST_OUT = 0.3;
const DUST_BACK = 0.34;
const WIDE = 0.07;
/** The glowing gas's place along the colours SKY gives (`hookup.ts` SKY_TONES: light blue). */
export const GAS = 1.5 / 8;
/** Sunlight on dust (daffodil). */
export const DUST = 6.5 / 8;
/** One dot is blown from the head to the end in so many seconds. */
const BLOWN = 9;

/** How much a comet `kelvin` warm gives off, 0 (only ice) to 1. */
export function smokes(kelvin: number): number {
  const over = (kelvin / SMOKES_AT) ** 4 - 1;
  return over > 0 ? over / (over + HALF_AT) : 0;
}

const part = (seed: number): number => { const v = Math.sin(seed * 12.9898) * 43758.5453; return v - Math.floor(v) - 0.5; };

/**
 * All a comet at (x, y, z) gives off, whose sun is at (sx, sy, sz): each dot, its light (0 to 1) and its place along the colours to `put`. `back`: the way it has come
 * from on its path, a unit across the line to its sun. `seed`: the comet's own; `clock`: seconds.
 */
export function tailOf(x: number, y: number, z: number, sx: number, sy: number, sz: number, back: readonly [number, number, number], kelvin: number, seed: number, clock: number, put: (x: number, y: number, z: number, light: number, tone: number) => void): void {
  const much = smokes(kelvin);
  if (much <= 0) return;
  // (From the sun to the comet, and on: the way its light and wind go.)
  const dx = x - sx, dy = y - sy, dz = z - sz;
  const far = Math.sqrt(dx * dx + dy * dy + dz * dz);
  const lit = Math.min(1, 1.8 * much);
  for (let n = 0; n < GAS_DOTS; n += 1) {
    const at = (n / GAS_DOTS + clock / BLOWN) % 1;
    const along = LONGEST * much * at;
    const aside = LONGEST * much * WIDE * at * far * 2;
    const own = seed * 31.7 + n * 3.1;
    put(x + dx * along + aside * part(own), y + dy * along + aside * part(own + 1), z + dz * along + aside * part(own + 2), lit * (1 - at) ** 0.7, GAS);
  }
  for (let n = 0; n < DUST_DOTS; n += 1) {
    const at = (n / DUST_DOTS + clock / (2.5 * BLOWN)) % 1;
    const along = DUST_OUT * much * at;
    // (The longer it has been gone, the farther behind it has fallen: that bends it.)
    const behind = DUST_BACK * much * at ** 1.7 * far;
    const aside = DUST_OUT * much * 0.12 * at * far * 2;
    const own = seed * 17.3 + n * 5.7 + 400;
    put(x + dx * along + back[0] * behind + aside * part(own), y + dy * along + back[1] * behind + aside * part(own + 1), z + dz * along + back[2] * behind + aside * part(own + 2), 0.8 * lit * (1 - at) ** 0.8, DUST);
  }
  for (let n = 0; n < HEAD_DOTS; n += 1) {
    const own = seed * 7.9 + n * 2.3 + 900;
    const off = n === 0 ? 0 : 0.012 * much * far;
    put(x + off * part(own), y + off * part(own + 1), z + off * part(own + 2), Math.min(1, 3 * much), GAS);
  }
}

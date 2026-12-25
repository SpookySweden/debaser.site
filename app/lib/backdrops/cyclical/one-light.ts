import type { KindId } from './places';

/**
 * A GALAXY'S LIGHT IS ONE SUM, whichever drawer has it (2026-12-25; measured: Temp/ONE-LIGHT/table.cjs).
 *
 * The light of all its cells added up (as light, not as the numbers of a colour), against its long half squared. A round smudge has `SMUDGE_HAS` of its ink so; its own
 * sky, made of its own suns, has `SKY_HAS` by its kind, whatever its age. Between the two its grains used to have four to six times less than the smudge at one roll, and a
 * giant's half of what its own sky has. Now they lead from the one to the other, the same share at every roll. The grains have the inks they had, and there are as many of them as that light takes, but never so many
 * that they close up into a disc: what light is left then is gathered in the ones there are, as the dots inside a galaxy have theirs (`glow.ts`).
 *
 * PURE: nothing here reads the screen, the palette or the clock.
 */
export const ONE_LIGHT = {
  /** The one switch. Off: as many grains as the stamp alone would have. */
  on: true as boolean,
  /** The zoom the smudge gives way at, and the one its own sky is wholly there from. */
  from: 11,
  full: 45,
};
/** What a dithered round smudge has, of its ink's light, over its half squared: pi / 3. */
const SMUDGE_HAS = Math.PI / 3;
/** What a galaxy's own sky has as it takes the oval's place. */
const SKY_HAS: Readonly<Record<KindId, number>> = { dwarf: 0.12, spiral: 0.12, giant: 0.15 };

const LINEAR = Float32Array.from({ length: 256 }, (_, v) => (v <= 10 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4));
/** A colour's light, 0 to 1. */
export const lightOf = (p: number): number => 0.2126 * LINEAR[p & 255] + 0.7152 * LINEAR[(p >>> 8) & 255] + 0.0722 * LINEAR[(p >>> 16) & 255];

/** The light a galaxy of ink `ink` has at `zoom`, over its long half squared. */
export function lightAt(kind: KindId, ink: number, zoom: number): number {
  const u = Math.max(0, Math.min(1, Math.log(zoom / ONE_LIGHT.from) / Math.log(ONE_LIGHT.full / ONE_LIGHT.from)));
  return (SMUDGE_HAS * Math.max(1e-4, lightOf(ink))) ** (1 - u) * SKY_HAS[kind] ** u;
}

/** How thick a stamp's cells lie, counted by how old they are read (four) and by how thick (sixteen): `Stamp.thick`. */
export const THICK = 16;
export function thickOf(dens: Uint8Array, shift: Int8Array): Uint16Array {
  const out = new Uint16Array(4 * THICK);
  for (let i = 0; i < dens.length; i += 1) if (dens[i] > 0) out[(shift[i] + 1) * THICK + Math.min(THICK - 1, dens[i] >> 4)] += 1;
  return out;
}
/**
 * How a stamp's grains come to `want` of light (over the long half squared, its core's own light taken off): so much thicker than they lie (`gain`), and each so much more light
 * (`each`: 1, but where they may lie no thicker). Read in `inks` (three tones each of four ages, the youngest first), `young` the share of its young grains that are.
 */
export function grainsFor(thick: Uint16Array, half: number, flat: number, inks: ArrayLike<number>, young: number, want: number, out: { gain: number; each: number }): void {
  const light = (n: number): number => lightOf(inks[n]);
  /** Its light and its lit cells with so much of `gain`, over its half squared. */
  let [has, lit] = [0, 0];
  const with_ = (gain: number): void => {
    [has, lit] = [0, 0];
    for (let s = 0; s < 4; s += 1) for (let d = 0; d < THICK; d += 1) {
      const count = thick[s * THICK + d];
      if (count === 0) continue;
      const lies = d * 16 + 8;
      const tone = lies >= 180 ? 2 : lies >= 90 ? 1 : 0;
      const n = (count * thickAt(lies, gain)) / (half * half);
      lit += n;
      // (A young one shows young or not.)
      has += n * (s === 0 ? young * light(tone) + (1 - young) * light(3 + tone) : light(s * 3 + tone));
    }
  };
  const most = LIES * Math.PI * flat;
  let gain = 1;
  for (let k = 0; k < 8; k += 1) {
    with_(gain);
    if (has <= 0) break;
    const by = Math.min(want / has, most / lit);
    // (Never fewer than it was made with: a small spiral whose core alone has the light was left a white square with no arms.)
    gain = Math.max(1, Math.min(MOST, gain * by));
    if (Math.abs(by - 1) < 0.02) break;
  }
  with_(gain);
  out.gain = has > 0 ? gain : 1;
  out.each = has > 0 ? Math.max(1, want / has) : 1;
}
const MOST = 60;
/** The thickest its grains are made to lie anywhere (of 1): some black stays between them in its very middle. */
const OPEN = 0.7;
/** What share of the cells that lie so thick (0 to 255) is lit with so much of `gain`. */
export const thickAt = (lies: number, gain: number): number => (gain <= 1 ? (lies / 255) * gain : Math.max(lies / 255, Math.min(OPEN, (lies / 255) * gain)));
/** The most of its oval a stamp's grains fill: with more they close up. */
const LIES = 0.2;
/** A colour with so many times the light, its hue as it is, no further than a colour goes. */
export function withLight(p: number, times: number): number {
  const [r, g, b] = [p & 255, (p >>> 8) & 255, (p >>> 16) & 255];
  const by = Math.min(times ** (1 / 2.2), 255 / Math.max(1, r, g, b));
  return ((p & 0xff000000) | Math.round(r * by) | (Math.round(g * by) << 8) | (Math.round(b * by) << 16)) >>> 0;
}

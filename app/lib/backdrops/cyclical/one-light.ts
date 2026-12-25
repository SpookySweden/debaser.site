import type { KindId } from './places';

/**
 * A GALAXY'S LIGHT IS ONE SUM, whichever drawer has it (2026-12-25; measured: Temp/ONE-LIGHT/table.cjs).
 *
 * The light of all its cells added up (as light, not as the numbers of a colour), against its long half squared. A round smudge has `SMUDGE_HAS` of its ink so; its own
 * sky, made of its own suns, has `SKY_HAS` by its kind, whatever its age. Between the two its grains used to have four to six times less than the smudge at one roll, and a
 * giant's half of what its own sky has. Now they lead from the one to the other, the same share at every roll. Nothing is brightened: the grains have the inks they had, and there are
 * as many of them as that light takes.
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
 * How much thicker than they lie a stamp's grains have to be for `want` of light (over the long half squared, its core's own light taken off), read in `inks` (three tones each of
 * four ages, the youngest first), `young` the share of its young grains that are. Never past where every cell it has is lit.
 */
export function thicker(thick: Uint16Array, half: number, inks: ArrayLike<number>, young: number, want: number): number {
  const light = (n: number): number => lightOf(inks[n]);
  // (Each lot's own light, once: a young one shows young or not.)
  let gain = 1;
  for (let k = 0; k < 10; k += 1) {
    let has = 0;
    for (let s = 0; s < 4; s += 1) for (let d = 0; d < THICK; d += 1) {
      const count = thick[s * THICK + d];
      if (count === 0) continue;
      const lies = d * 16 + 8;
      const tone = lies >= 180 ? 2 : lies >= 90 ? 1 : 0;
      const own = s === 0 ? young * light(tone) + (1 - young) * light(3 + tone) : light(s * 3 + tone);
      has += count * Math.min(1, (lies / 255) * gain) * own;
    }
    const share = has / (half * half);
    if (share <= 0) return 1;
    const by = want / share;
    gain = Math.max(0.1, Math.min(MOST, gain * by));
    if (Math.abs(by - 1) < 0.02) break;
  }
  return gain;
}
/** (An old giant's dim grains have to lie thickest: its own sky fills more than half the cells it covers.) */
const MOST = 60;

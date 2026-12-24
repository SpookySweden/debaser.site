/**
 * HEARTH's maps of a galaxy (`../starfieldplus/hearth.ts` draws by them): five numbers a place, SIDE x SIDE places, side by side: old suns, suns a while old, young suns,
 * births, gas; each against its own mean over the disc, so that one scale serves every galaxy. Pure: the same for everybody.
 *   `coarseMap`: at once, read off the field every sun and cloud is dealt by (`field.ts`: the same arms, lanes and heart, all smooth)
 */
import { BOX, MAPS, SIDE } from '../starfieldplus/hearth';
import { fieldFor, type FieldAt } from './field';
import { RADIUS, type Kind } from './layout';

/** How long the maps' one is in the galaxy's units: its radius as built; a dwarf's smear is longer than what it is dealt as. */
export const unitOf = (kind: Kind, radius: number): number => radius * (kind === 'dwarf' ? 1.5 : 1);

/** Each of the five against its mean between these two shares of the radius (a dwarf has no hollow middle: from its middle). */
const MEAN = { from: 0.25, to: 0.85 };
/** Kept in steps this fine: a last place that differs from machine to machine is the same place on all of them. */
const FINE = 4096;
export function evened(map: Float32Array, kind: Kind): Float32Array {
  const [r0, r1] = [((kind === 'dwarf' ? 0 : MEAN.from) / BOX) * SIDE, (MEAN.to / BOX) * SIDE];
  for (let k = 0; k < MAPS; k += 1) {
    let s = 0;
    let many = 0;
    for (let y = 0; y < SIDE; y += 1) for (let x = 0; x < SIDE; x += 1) {
      const r = Math.sqrt((x + 0.5 - SIDE / 2) ** 2 + (y + 0.5 - SIDE / 2) ** 2);
      if (r < r0 || r >= r1) continue;
      s += map[(y * SIDE + x) * MAPS + k];
      many += 1;
    }
    const by = s > 0 ? many / s : 0;
    for (let i = k; i < map.length; i += MAPS) map[i] = Math.round(map[i] * by * FINE) / FINE;
  }
  return map;
}

/** The maps as the field alone has them. */
export function coarseMap(kind: Kind, seed: number): Float32Array {
  const R = RADIUS[kind];
  const unit = unitOf(kind, R);
  const field = fieldFor(kind, seed, R, 'young');
  const map = new Float32Array(SIDE * SIDE * MAPS);
  const o: FieldAt = { stars: 0, gas: 0, dust: 0, young: 0, arm: 0 };
  for (let y = 0; y < SIDE; y += 1) for (let x = 0; x < SIDE; x += 1) {
    const q = (y * SIDE + x) * MAPS;
    field.at(((x + 0.5) / SIDE - 0.5) * BOX * unit, 0, ((y + 0.5) / SIDE - 0.5) * BOX * unit, o);
    map[q] = o.stars;
    map[q + 1] = o.young * 0.6 + o.arm * 0.2 * o.stars;
    map[q + 2] = o.young;
    map[q + 3] = o.young ** 5;
    map[q + 4] = o.dust;
  }
  return evened(map, kind);
}

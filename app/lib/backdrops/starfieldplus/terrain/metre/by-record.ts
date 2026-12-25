/**
 * THE LAND'S RECORD at METRE (docs/lanes/land-record/BRIEF.md, 5.4): what lies on its ground, by the shares of the level above. METRE's own sums say WHERE rock looks out, where it is wet, where bare; the parent's shares say HOW MUCH (`shares.ts`, as at
 * every level). What METRE said is kept wherever it is among what was dealt; where it isn't, the ground's layers are changed as little as makes them the other kind, so whoever draws from the layers draws the same land.
 * Rivers, their gravel and their sand are lines: they aren't dealt. Nothing on the site reads this yet.
 */
import { K, LAND_KINDS, REACH, WIDE } from '../grown/shares';
import { LIES } from './make';
import { KEEPS, EDGE as PIECE } from '../grown/ball';

/** Of which kind each of METRE's tops is; `null`: a river's or the sea's own, not dealt. */
const OF: Readonly<Record<number, number | null>> = {
  [LIES.ROCK]: K.ROCK, [LIES.GRAVEL]: null, [LIES.SCREE]: K.SCREE, [LIES.SAND]: K.SAND, [LIES.SOIL]: K.SOIL, [LIES.GRASS]: K.MEADOW, [LIES.DRY]: K.MEADOW, [LIES.HEATH]: K.MEADOW, [LIES.SEDGE]: K.MEADOW, [LIES.REED]: K.MARSH,
  [LIES.SNOW]: K.SNOW, [LIES.ICE]: K.ICE, [LIES.LAVA]: K.ROCK, [LIES.DUST]: K.SOIL, [LIES.MAT]: K.MOSS, [LIES.SEA]: null, [LIES.LAKE]: null,
};
export const kindOfTop = (lies: number): number | null => OF[lies & 127] ?? null;
/** Would METRE's own top do for a dealt kind? (A meadow holds straw, heath and sedge as well: the map's meadow is their mixture.) */
export const serves = (lies: number, kind: number): boolean => { const l = lies & 127; return kindOfTop(l) === kind || (kind === K.STRAW && (l === LIES.DRY || l === LIES.HEATH)) || (kind === K.MARSH && l === LIES.SEDGE) || (kind === K.CRUST && (l === LIES.DRY || l === LIES.SOIL)) || ((kind === K.BROAD || kind === K.NEEDLE) && l >= LIES.GRASS && l <= LIES.REED); };

/** What METRE's piece says for the dealing: leads (WIDE by WIDE by LAND_KINDS) and what isn't dealt. `crowns`: KEEPS by KEEPS, 1 where a tree's crown stands over the ground; `fray`: an even wander, -1 to 1, some metres wide. */
export function leadsOfMetre(p: { lies: Uint8Array; soil: Uint16Array; wet: Uint8Array }, crowns: Uint8Array, fray: Float32Array): { leads: Float32Array; water: Uint8Array } {
  const leads = new Float32Array(WIDE * WIDE * LAND_KINDS), water = new Uint8Array(WIDE * WIDE);
  for (let y = 0; y < WIDE; y += 1) for (let x = 0; x < WIDE; x += 1) {
    const w = y * WIDE + x, k = w * LAND_KINDS, o = (y - REACH + PIECE) * KEEPS + x - REACH + PIECE, own = kindOfTop(p.lies[o]), wet = p.wet[o] / 255, soil = p.soil[o] / 1000, f = fray[w];
    if (own === null) { water[w] = K.FRESH; continue; }
    // (Rock looks out where the soil is thinnest, first where METRE has it bare; the fray only bends the edge.)
    leads[k + K.ROCK] = (own === K.ROCK ? 1.2 : -1.5 - 12 * Math.min(0.4, soil)) + 1.8 * f; leads[k + K.SCREE] = (own === K.SCREE ? 1.5 : -4 - 10 * Math.min(0.4, soil)) + f;
    leads[k + K.SOIL] = (own === K.SOIL ? 1.2 : -1.5 - 8 * Math.min(0.4, soil)) - 1.8 * f; leads[k + K.SNOW] = own === K.SNOW ? 2 : -4 + f; leads[k + K.SAND] = own === K.SAND ? 3 : 0;
    leads[k + K.STRAW] = 9 * (0.4 - wet) + 1.5 * f; leads[k + K.MARSH] = 14 * (wet - 0.7) + f; leads[k + K.MOSS] = 3 * (0.5 - soil) + 1.5 * f; leads[k + K.CRUST] = 6 * (0.35 - wet) - f;
    leads[k + K.BROAD] = leads[k + K.NEEDLE] = (crowns[o] ? 4 : -1) + 0.5 * f; leads[k + K.MEADOW] = own === K.MEADOW ? 1 : 0;
  }
  for (let k = 0; k < leads.length; k += 1) leads[k] = Math.round(leads[k] * 512) / 512;
  return { leads, water };
}

/** The layers of one sample made into those of a kind: soil, sand, gravel (metres), wetness. What METRE says is moved no farther than it must. */
export const LAYER = { soil: 0, sand: 0, gravel: 0, wet: 0 };
export function layersFor(kind: number): void {
  const o = LAYER, between = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
  if (kind === K.ROCK) { o.soil = 0; o.sand = 0; o.gravel = 0; }
  else if (kind === K.SCREE) { o.soil = 0; o.sand = 0; o.gravel = Math.max(o.gravel, 0.4); }
  else if (kind === K.SAND) { o.soil = 0; o.sand = Math.max(o.sand, 0.5); }
  else if (kind === K.SOIL) { o.soil = 0.052; o.sand = 0; }
  else if (kind === K.STRAW || kind === K.CRUST) { o.soil = Math.max(o.soil, 0.24); o.wet = Math.min(o.wet, 0.2); }
  else if (kind === K.MARSH) { o.soil = Math.max(o.soil, 0.3); o.wet = Math.max(o.wet, 0.86); }
  else if (kind === K.MEADOW || kind === K.BROAD || kind === K.NEEDLE) { o.soil = Math.max(o.soil, 0.3); o.wet = between(o.wet, 0.42, 0.72); }
}

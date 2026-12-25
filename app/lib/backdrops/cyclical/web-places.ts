import { livesOf, type Lives } from './web-births';
import { movedBy, type Cloth } from './web-cloth';
import { LATTICES, type Ripples } from './web-ripples';

/**
 * THE WEB IN DEPTH, the door for places: the site's own galaxies and holes, asked for by where in the cloth they began (`q`, three numbers each, map widths), and handed back
 * with every moment of the web, of that same moment. Between two moments the page runs in a straight line, as `carry` does and in step with the picture (`turned`). Nothing is
 * drawn by it yet: the next lane's galaxies go through the page's caster as a list of their own (`READINGS_MOST` in `web-cast.ts`), so that what hides a grain hides a galaxy.
 */
/** What is asked for. `id`: another number for another list, so that two moments are never read as one. */
export type Asked = { id: number; q: Float32Array; /** Their light goes by how far the cloth has fallen in there: a galaxy in a hollow is a faint one. */ weigh?: boolean; /** Three dice each (0 to 1): their lives are wanted with them (`web-births.ts`). */ dice?: Float32Array };
/** Where they are at one moment: x, y, z and how much of their light there is (`web-life.ts`), four each. UNFOLDED: a place that has left the box or the map's block is told beyond its side and does not come in at the other. */
export type Places = { id: number; at: Float32Array; lives?: Lives };

/** The helper's side. */
export function placesAt(cloth: Cloth, { id, q, weigh }: Asked): Places {
  const at = new Float32Array((q.length / 3) * 4);
  const by = new Float64Array(5);
  for (let i = 0, o = 0; i < q.length; i += 3, o += 4) {
    movedBy(cloth, q[i], q[i + 1], q[i + 2], by);
    at[o] = q[i] + by[0];
    at[o + 1] = q[i + 1] + by[1];
    at[o + 2] = q[i + 2] + by[2];
    const fell = Math.min(1, by[3] / 0.012);
    at[o + 3] = weigh === true ? by[4] * (0.002 + 0.998 * fell * fell * fell * fell) : by[4];
  }
  return { id, at };
}

/** When each of them lights and how long it burns: once for a list. Those that began in the block by the block's own ripples, those beside it by the box's. */
export function livesFor({ q, dice }: Asked, { at, amp }: Ripples): Lives | undefined {
  if (dice === undefined) return undefined;
  const [far, own] = [{ at: at[0], lattice: 0, amp } as const, { at: at[2], lattice: 2, amp } as const];
  const { from, dim, cell } = LATTICES[2];
  const inBlock = (i: number): boolean => [0, 1, 2].every((c) => q[i * 3 + c] >= from[c] && q[i * 3 + c] < from[c] + dim[c] * cell);
  return livesOf((i) => (inBlock(i) ? own : far), q, dice);
}

/** What the page holds of the web: the moment before, the one after (if there is one), and how far it has gone from the one to the other (0 to 1). */
export type Held = { before: { places: Places | null } | null; after: { places: Places | null } | null; turned: number };
/** Where place `i` of list `id` is now: x, y, z, light into `out`. False while the web has no word on that list. */
export function placeOf({ before, after, turned }: Held, id: number, i: number, out: Float32Array | Float64Array | number[]): boolean {
  const a = before?.places;
  if (a == null || a.id !== id || i * 4 >= a.at.length) return false;
  const b = after?.places?.id === id ? after.places : a;
  for (let k = 0; k < 4; k += 1) out[k] = a.at[i * 4 + k] + (b.at[i * 4 + k] - a.at[i * 4 + k]) * turned;
  return true;
}

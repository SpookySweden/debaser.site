import { CYCLICAL_SEED, hash, LATTICES, makeCycle, patchRailsOf } from './rails';
import { TRUE_MAP } from './true-map';

/**
 * ANOTHER LINE OF CAUSES (`through-switch.ts`): the same universe with one cause changed at its start. The same number, so the same old holes, web, galaxies' places, kinds and dates; and every galaxy is made from its own number
 * and the cause's together, so its suns, worlds, weathers and lives are others. It goes by the universe and the line alone: never by who goes, when, or at what DETAIL.
 *
 * THE CAUSE is a galaxy: the last one that the universe a line higher takes in. Our reading: what a hole takes in is in the beginning within it, so the line below grows from what the line above ended with.
 * For the lines above everybody's there is no such galaxy to ask, since a beginning cannot be read from inside: theirs is a number, chosen once.
 */
const CHOSEN = 77;
/** The galaxy of universe `n` that is taken last (its patch), worked out once; the first of two that go together. (At LOW: a galaxy's life goes by no DETAIL. And
 * never by a table of THE TRUE MAP: one visitor has it in time and another has not, and the cause is to be the same for both.) */
const LASTS = new Map<string, number>();
export function lastTaken(u: number, n: number): number {
  const key = `${u} ${n}`;
  const kept = LASTS.get(key);
  if (kept !== undefined) return kept;
  const tables = TRUE_MAP.on;
  TRUE_MAP.on = false;
  let swallow: Float32Array;
  try {
    ({ swallow } = patchRailsOf(makeCycle(u, n, { detail: 'low' })));
  } finally {
    TRUE_MAP.on = tables;
  }
  let last = -1;
  for (let i = 0; i < swallow.length; i += 1) if (swallow[i] < Infinity && (last < 0 || swallow[i] > swallow[last])) last = i;
  if (LASTS.size >= 8) LASTS.clear();
  LASTS.set(key, last);
  return last;
}

/** The one cause of `line` in universe `n`, a number. (The last one asked for is kept: every galaxy of the map asks.) */
const asked = { line: 0, u: 0, n: 0, cause: 0 };
export function causeOf(line: number, u: number, n: number): number {
  if (asked.line !== line || asked.u !== u || asked.n !== n) Object.assign(asked, { line, u, n, cause: workedOut(line, u, n) });
  return asked.cause;
}
function workedOut(line: number, u: number, n: number): number {
  if (line > 0) return hash(CYCLICAL_SEED, CHOSEN, u, n, line);
  const last = Math.max(0, lastTaken(u, n));
  const cols = LATTICES.high.matter[0];
  // (That galaxy's number in everybody's line, as `galaxies.ts` has it, and then in the line above this one.)
  return inLine(line + 1, u, n, hash(CYCLICAL_SEED, 12, u, n, last % cols, Math.floor(last / cols)));
}

/** A galaxy's number in `line`, from its number in everybody's (`own`). */
export const inLine = (line: number, u: number, n: number, own: number): number => (line === 0 ? own : hash(own, causeOf(line, u, n)));

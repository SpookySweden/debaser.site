/** METRE: what a piece may be asked (METRE.md, 4 and 7): the nearest line to a place in it, and its ground with the bed cut in. */
import { KEEPS } from '../grown/ball';
import { between } from './field';
import { CH, bedAt, type Near } from './lines';
import { finder } from './lists';
import type { Metre } from './make';
import { metreWhere, metric } from './net';

const finders = new WeakMap<Metre, (x: number, y: number, c: Near) => boolean>();
/** Into `CH`: the nearest line within six metres of its bank to (x, y) of this piece; false: none. */
export function channelAt(p: Metre, x: number, y: number): boolean {
  let find = finders.get(p);
  if (find === undefined) {
    const o = metreWhere(p.name);
    find = finder(p.lines, metric(o.a0 + o.side / 2, o.b0 + o.side / 2), 6);
    finders.set(p, find);
  }
  return find(x, y, CH);
}
/** The ground one sees at (x, y): the lower of the piece's own and the bed. */
export function groundAt(p: Metre, x: number, y: number): number {
  const h = between(p.h, KEEPS, Math.min(x, KEEPS - 1.001), Math.min(y, KEEPS - 1.001));
  return channelAt(p, x, y) ? Math.min(h, bedAt(CH)) : h;
}

import { anchorPlaces } from './sorts';
import type { Skeleton } from './skeleton';

/**
 * GALAXY MEANING part M2, THE SEATS' LIST PLACES (thinker OMEGA-STRUCTURE, `GALAXY-MEANING.md` "PART M2", 2026-12-12). Which list
 * place (which system of the galaxy) sits on each seat of its skeleton, by a fixed rule that needs no system made:
 * - the court: seats 0 to 5 take list places 0 to 5 (the court's chief anchor is place 0);
 * - the other anchors, by rank, take the anchor places (`anchorPlaces`: 7, 14, 29, then 6, 8, 9, 10; hidden ones the last that are not odd);
 * - every other seat takes the next free place in the skeleton's seat order (lead arm first, from the heart outward), so a galaxy that is
 *   thinned to its first N loses its fringe first and its trunk from the rim inward, last.
 * A seat whose place is `count` or more has none (-1). PORTABLE: pure, no clock, no random, nothing from the browser.
 */
export function seatPlaces(skeleton: Skeleton, count: number): Int16Array {
  const seats = skeleton.seats;
  const out = new Int16Array(seats.length).fill(-1);
  const used = new Set<number>();
  const give = (seat: number, place: number): void => {
    out[seat] = place;
    used.add(place);
  };
  skeleton.court.forEach((seat, n) => give(seat, n));
  const hidden = skeleton.anchors.filter((i) => seats[i].hidden).length;
  const places = anchorPlaces(skeleton.anchors.length, hidden);
  skeleton.anchors.forEach((seat, rank) => {
    if (seats[seat].role === 'court') return;
    const place = places[rank];
    if (place !== undefined && !used.has(place)) give(seat, place);
  });
  let next = 0;
  for (let i = 0; i < seats.length; i += 1) {
    if (out[i] >= 0) continue;
    while (used.has(next)) next += 1;
    give(i, next);
  }
  for (let i = 0; i < out.length; i += 1) if (out[i] >= count) out[i] = -1;
  return out;
}

import type { Npc } from '../world/Npc';

// What a mind can do comes with age. Every rule that lets somebody act, or be acted on as one who answers for
// themselves, asks here, so a newborn neither walks nor steals nor hates, and is never asked for food.
//
//   0      is carried: fed, missed, mourned; it walks nowhere, chooses nothing and holds nothing against anybody
//   1-4    keeps near whoever raises it, takes what it's given, likes; no grudge, no foraging, no stealing, no saying no
//   5-11   forages close by, resents, takes food that isn't theirs, asks and is asked; from 8, helps in the field
//   12-17  everything but love
const FROM = {
  walk: 1, // on its own legs, near whoever raises it
  talk: 1, // spends moments with others, and likes them for it
  choose: 5, // has a mind of its own: goals, and why
  resent: 5, // holds something against somebody
  answer: 5, // others may hold something against it, and ask it for food: it can say no
  witness: 5, // sees what others do for what it is
  forage: 5, // fetches its own food, close by
  steal: 5,
  toil: 8, // lends a hand in the field, at half a grown-up's pace
  confide: 12, // talks deeply, talks others round
  roam: 12, // looks for food far off, moves house
  band: 12,
  care: 12, // picks up a child nobody carries
  leave: 12, // sets off to live elsewhere
  fend: 13, // is nobody's to feed any more
  love: 18, // and have a child
} as const;
export type Ability = keyof typeof FROM;

/** The oldest anybody is while carrying a child, its birth included. */
export const OLDEST_CARRIER = 45;

/** Can this one do that yet? (`Npc.years` = whole years, kept by Population; null = a grown-up of unknown age.) */
export function can(npc: Npc, what: Ability): boolean {
  return npc.years === null || npc.years >= FROM[what];
}

/** Carried, not walking. */
export const isBaby = (npc: Npc): boolean => !can(npc, 'walk');

/** Raised by somebody it keeps near to, and fed by hand. */
export const isSmall = (npc: Npc): boolean => !can(npc, 'choose');

/** May it hold a memory worth `value` of somebody? A newborn knows only its own family (`bond`); a small child only likes. */
export function holds(npc: Npc, value: number, bond = false): boolean {
  return value < 0 ? can(npc, 'resent') : bond || can(npc, 'talk');
}

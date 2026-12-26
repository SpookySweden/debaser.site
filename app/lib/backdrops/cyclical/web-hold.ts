import { sharesOf, THROW } from './web-throw';

/**
 * HOW MUCH THE WEB MAY HOLD, one limit over all its threads together (docs/lanes/web-memory/REPORT.md). Three hold something: the helper that makes patches and weaves their leaves (it keeps no more than it is at work with, `web-zoom.ts`: a fixed share),
 * the helper of the pictures (the leaves: each lies there and nowhere else), and the page (the pictures of the way to one galaxy). The leaves have what the others leave: what is farthest from what one looks at goes first, and of two alike what was longest not looked at;
 * and nothing is woven that would have to go at once. What has gone is woven again when one comes near it: the same leaf to the last digit.
 */
export const HOLDS = { /** Megabytes, all together. */ most: 600, /** Of these the helper that weaves, at work: its kernel (266 at the most, given back after each piece of work), and what is kept from one to the next (some 75). */ weaver: 340, /** And while it makes the way to one galaxy, which has leaves of its own and wide pictures. */ toward: 170, /** A way of a patch that nobody has woven yet is taken to be so large. */ way: 55, /** THE LEAVES ALWAYS HAVE SO MUCH, whoever else holds something: the two depths in the picture (199 at the dearest place) and the one that comes with the next roll or two (55). With less a few smooth beams stood on empty ground while one rolled in. */ least: 255 };
/** What the page itself holds (bytes), told by `toward-pane.ts`; and whether that way is being made. */
export const PAGE = { bytes: 0, makes: false };
const MB = 1048576;
/** So much the leaves may have (bytes). */
const leavesMost = (): number => Math.max(HOLDS.least * MB, (HOLDS.most - HOLDS.weaver - (PAGE.makes ? HOLDS.toward : 0)) * MB - PAGE.bytes);

/** A patch whose leaves are there, or are to be: by the box's three ways, how many bytes, and how many when all of it was last there or will be. */
export type Holding = { /** Of each way so many bytes are its first quarter, every fourth leaf: a whole picture already; 0 till all of that is there. */ first: [number, number, number]; name: number; depth: number; bytes: [number, number, number]; full: [number, number, number]; /** Which ways it has leaves at all. Bent to the map's galaxies (`flat`) it has those square to the eye there and no others (`web-loom.ts`); and one whose leaves can't be woven counts as having none. */ ways: [boolean, boolean, boolean] };
export const holding = (name: number, depth: number, flat = false): Holding => ({ first: [0, 0, 0], name, depth, bytes: [0, 0, 0], full: [0, 0, 0], ways: [!flat, !flat, true] });
/** What one looks at: how deep, which way, and by which patches. */
export type Looks = { sees: number; depth: number; ahead: readonly number[]; names: readonly (number | undefined)[] };
/** ONE WORD FOR BOTH SIDES: which depths the page waits for (`under-pane.ts`). They are in the picture, whatever is reckoned here from how deep it is: by two words each waited for what the other didn't let in. */
export const WANTS: { depths: readonly number[] } = { depths: [] };
/** How far a way of a patch is from being seen: 0, it is in the picture. */
function rankOf({ name, depth: k, ways }: Holding, way: number, { sees, depth, ahead, names }: Looks): number {
  if (!ways[way]) return 30;
  // (A leaf nearly edge on has no share in a picture.)
  if (sharesOf(ahead, undefined, depth)[way] < THROW.least) return 20 + Math.abs(k - depth);
  if (names.includes(name) || WANTS.depths.includes(k)) return 0;
  // (The whole box is in a picture only where that says so: under the map it is never drawn.)
  if (k === sees || (k === sees - 1 && k > 0) || (sees < 1 && k === 1)) return 1;
  return k === sees + 1 ? 2 : k === 0 && depth < 1.6 ? 3 : 4 + Math.abs(k - depth);
}
/** All of a patch's leaves of a way are there. */
const wholeOf = ({ bytes, full }: Holding, way: number): boolean => full[way] > 0 && bytes[way] >= full[way] * 0.999;
/**
 * WHOEVER STANDS ANYWHERE HAS THE NEXT TWO WIDER DEPTHS STANDING WHOLE, and at the map the box about it: of each its first quarter, which makes a picture to every edge (some 11 to 25 MB). It is there before anything finer comes, and never goes while one is there:
 * rolling out nobody could weave it in time, and one stood before black.
 */
const widerOf = (k: number, sees: number): boolean => (k > 0 ? k === sees - 2 || k === sees - 3 : sees <= 2);
/** And no more than so much is reckoned for one that isn't there yet. */
const QUARTER = 25;
/** Nobody waits without an end (`under-pane.ts`): what the picture has waited for too long may come, limit or none. */
export const WAITS = { long: false };
/**
 * Which ways of which patches may be there, the nearest first until the limit is reached, and which have to go for it. WHAT ONE LOOKS AT COMES FIRST: the patches of the picture always may; nothing farther ahead while any of those isn't whole. THE OLDER CHAIN STAYS WHOLE, all its depths, until
 * the new one has a first quarter (a whole picture) of every depth in the picture; then all of the old goes at once, and the rest of the new is woven. So never more than those quarters are there beside a whole old chain.
 */
export function shared(all: readonly Holding[], looks: Looks): { may: (name: number, way: number, /** One of its first quarter. */ first?: boolean) => boolean; goes: { name: number; way: number; /** But for its first quarter. */ but?: boolean }[] } {
  const older = (it: Holding, way: number): Holding[] => all.filter((o) => o.depth === it.depth && o.name < it.name && o.bytes[way] > 0);
  const fits = new Set<string>();
  const stands = new Set<string>();
  const past = new Set<string>();
  const list = all.flatMap((it) => [0, 1, 2].map((way) => ({ it, way, rank: rankOf(it, way, looks) }))).sort((a, b) => a.rank - b.rank || b.it.depth - a.it.depth || b.it.name - a.it.name || a.way - b.way);
  const newest = (it: Holding): boolean => !all.some((o) => o.depth === it.depth && o.name > it.name);
  // (Of every depth in the picture the newest has its first quarter, or there is no older one that stands for it.)
  const ready = list.every(({ it, way, rank }) => rank > 0 || !newest(it) || it.first[way] > 0 || wholeOf(it, way) || !older(it, way).some((o) => o.first[way] > 0));
  /** Only the first quarter of these, as yet. */
  const begins = new Set<string>();
  let lacks = false;
  for (const { it, way, rank } of list) {
    if (rank > 0) break;
    // (One that a newer one has followed is never woven any more: nobody waits for it.)
    if (!newest(it)) continue;
    const had = older(it, way);
    if (!wholeOf(it, way)) lacks = true;
    // (Of the older ones the last that makes a picture stands for it; one that was only begun is no use to anybody.)
    const last = had.filter((o) => o.first[way] > 0).at(-1);
    for (const o of had) (!ready && o === last ? stands : past).add(`${o.name} ${way}`);
    if (!ready && !WAITS.long) begins.add(`${it.name} ${way}`);
  }
  const most = leavesMost();
  let sum = 0;
  // (And the wider ones: the newest's first quarter, and till that is there an older one's.)
  const quarters = new Set<string>();
  for (const { it, way, rank } of list) {
    if (rank === 0 || rank >= 20 || !widerOf(it.depth, looks.sees) || !newest(it)) continue;
    const [last, ...rest] = older(it, way).filter((o) => o.first[way] > 0).reverse();
    quarters.add(`${it.name} ${way}`);
    if (last !== undefined && it.first[way] === 0) quarters.add(`${last.name} ${way}`);
    for (const o of it.first[way] > 0 && last !== undefined ? [last, ...rest] : rest) past.add(`${o.name} ${way}`);
    sum += it.first[way] > 0 ? it.first[way] : QUARTER * MB;
  }
  let over = false;
  for (const { it, way, rank } of list) {
    const its = `${it.name} ${way}`;
    if (past.has(its)) continue;
    // (What it has of its own stays; more than its first quarter comes when the old chain has gone.)
    if (begins.has(its) && !wholeOf(it, way)) {
      sum += it.first[way] > 0 ? it.first[way] : QUARTER * MB;
      continue;
    }
    const shown = rank === 0 || stands.has(its);
    // (What is there already may stay while there is room; what isn't waits for the picture.)
    if (!shown && (over || (lacks && it.bytes[way] === 0))) continue;
    sum += Math.max(it.bytes[way], it.full[way] > 0 ? it.full[way] : HOLDS.way * MB);
    if (!shown && sum > most) {
      over = true;
      continue;
    }
    fits.add(its);
  }
  let there = all.reduce((s, { bytes }) => s + bytes[0] + bytes[1] + bytes[2], 0);
  const goes: { name: number; way: number; but?: boolean }[] = [];
  for (const { it, way } of list.reverse()) {
    const its = `${it.name} ${way}`;
    if (it.bytes[way] === 0 || fits.has(its) || begins.has(its) || (there <= most && !past.has(its))) continue;
    const but = quarters.has(its) && it.first[way] > 0;
    if (but && it.bytes[way] <= it.first[way]) continue;
    if (quarters.has(its) && !but) continue;
    there -= it.bytes[way] - (but ? it.first[way] : 0);
    goes.push({ name: it.name, way, but });
  }
  return { may: (name, way, first = false) => fits.has(`${name} ${way}`) || (first && (begins.has(`${name} ${way}`) || (!lacks && quarters.has(`${name} ${way}`)))), goes };
}

import { PROFILE_BLOCKS, PROFILE_GRID, checkLayout, kindsNotPlaced, layoutRows, placeBlock, readingOrder, removeBlock, type ProfileBlockKind, type ProfileLayout, type ProfileLayoutBlock } from '../profile/layout';

/**
 * Arranging the blocks of the one-page profile. What is kept is the site's own arrangement and nothing else (`../profile/layout.ts`:
 * twelve columns, the same kinds, sizes and limits), so a page arranged here stands arranged on the older page too.
 *
 * Two things differ from the older editor. The head of this page (face, name, song) is large and stays where it is, so those three
 * lie together at the top of the arrangement and the rest stands under them. And nothing is refused for want of room: a block put on
 * another pushes that one down.
 */
export const HEAD: readonly ProfileBlockKind[] = ['name', 'picture', 'song'];
export const isHead = (block: ProfileLayoutBlock): boolean => HEAD.includes(block.kind);
const WIDE = PROFILE_GRID.columns;

/**
 * How a page stands here that nobody has arranged: every block the older page begins with, close together under the head, what people
 * mostly have first. (The older page's own beginning leaves room beside its small picture and its song, which are not there here.)
 */
export const UNARRANGED: ProfileLayout = [
  { id: 'name', kind: 'name', x: 0, y: 0, w: 7, h: 4 },
  { id: 'picture', kind: 'picture', x: 0, y: 4, w: 3, h: 8 },
  { id: 'song', kind: 'song', x: 3, y: 4, w: 5, h: 8 },
  { id: 'bio', kind: 'bio', x: 0, y: 12, w: 6, h: 5 },
  { id: 'comments', kind: 'comments', x: 7, y: 12, w: 5, h: 5 },
  { id: 'board', kind: 'board', x: 0, y: 18, w: 6, h: 4 },
  { id: 'tags', kind: 'tags', x: 7, y: 18, w: 5, h: 4 },
  { id: 'wire', kind: 'wire', x: 0, y: 23, w: 12, h: 1 },
  { id: 'letters', kind: 'letters', x: 0, y: 25, w: 6, h: 4 },
  { id: 'playlists', kind: 'playlists', x: 7, y: 25, w: 5, h: 4 },
  { id: 'room', kind: 'room', x: 0, y: 30, w: 12, h: 9 },
];

const meet = (a: ProfileLayoutBlock, b: ProfileLayoutBlock) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const orderOf = (layout: ProfileLayout) => readingOrder(layout).map((block) => block.id);
const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((each, at) => each === b[at]);

/** The rows of `layout` for which `gone` is true are taken out; what stands lower moves up by as many. */
function without(layout: ProfileLayout, gone: (row: number) => boolean): ProfileLayout {
  return layout.map((block) => ({ ...block, y: block.y - Array.from({ length: block.y }, (_, row) => row).filter(gone).length }));
}
const fills = (layout: ProfileLayout) => (row: number) => layout.some((block) => block.y <= row && row < block.y + block.h);

/**
 * The same arrangement with the head at the top and the rest under it. The gaps somebody left stay; only the rows go that the head
 * alone held. A page that stands so already is answered as it is.
 */
export function seated(layout: ProfileLayout): ProfileLayout {
  const head = layout.filter(isHead);
  const rest = layout.filter((block) => !isHead(block));
  const ofHead = fills(head);
  const ofRest = fills(rest);
  const top = without(head, (row) => !ofHead(row));
  const from = layoutRows(top);
  const under = without(rest, (row) => ofHead(row) && !ofRest(row)).map((block) => ({ ...block, y: block.y + from }));
  return fitted([...top, ...under]);
}

/** A page grown past its last row gives up empty rows, the lowest first. */
function fitted(layout: ProfileLayout): ProfileLayout {
  let over = layoutRows(layout) - PROFILE_GRID.maxRows;
  if (over <= 0) return layout;
  const held = fills(layout);
  const give = new Set<number>();
  for (let row = layoutRows(layout) - 1; row >= 0 && over > 0; row -= 1) {
    if (held(row)) continue;
    give.add(row);
    over -= 1;
  }
  return without(layout, (row) => give.has(row));
}

/** What may be kept, or null: the site's own rules have the last word. */
const allowed = (layout: ProfileLayout): ProfileLayout | null => {
  const next = fitted(layout);
  return checkLayout(next).ok ? next : null;
};

/** Where the blocks under the head begin. */
export const firstRow = (layout: ProfileLayout): number => layoutRows(layout.filter(isHead));
/** The blocks under the head, in reading order, with rows counted from there. */
export function underHead(layout: ProfileLayout): ProfileLayout {
  const from = firstRow(layout);
  return readingOrder(layout.filter((block) => !isHead(block))).map((block) => ({ ...block, y: block.y - from }));
}

export type Place = { x: number; /** Counted from the first row under the head. */ y: number; w: number; h: number };
const between = (least: number, most: number, value: number) => Math.min(most, Math.max(least, value));

/** A place made one the block may have: within its smallest and largest, within the page. */
export function within(kind: ProfileBlockKind, place: Place): Place {
  const { min, max } = PROFILE_BLOCKS[kind];
  const w = between(min.w, max.w, Math.round(place.w));
  const h = between(min.h, max.h, Math.round(place.h));
  return { w, h, x: between(0, WIDE - w, Math.round(place.x)), y: Math.max(0, Math.round(place.y)) };
}

/** One block put somewhere, in some size. What it lies on moves down, and what that lies on. */
export function put(layout: ProfileLayout, id: string, place: Place): ProfileLayout | null {
  const held = layout.find((block) => block.id === id);
  if (held === undefined || isHead(held)) return null;
  const to = within(held.kind, place);
  const mine = { ...held, ...to, y: to.y + firstRow(layout) };
  const stand: ProfileLayoutBlock[] = [mine];
  for (const block of readingOrder(layout.filter((each) => each.id !== id))) {
    const next = { ...block };
    for (;;) {
      const hit = stand.find((each) => meet(each, next));
      if (hit === undefined) break;
      next.y = hit.y + hit.h;
    }
    stand.push(next);
  }
  return allowed(stand);
}

/** One block put right before another in reading order, or last (`null`): what moving means where the blocks stand in one column. */
export function before(layout: ProfileLayout, id: string, target: string | null): ProfileLayout | null {
  const mine = layout.find((block) => block.id === id);
  const at = target === null ? null : layout.find((block) => block.id === target);
  if (mine === undefined || isHead(mine) || at === undefined || id === target || (at !== null && isHead(at))) return null;
  const others = orderOf(layout).filter((each) => each !== id);
  const cut = target === null ? others.length : others.indexOf(target);
  const want = [...others.slice(0, cut), id, ...others.slice(cut)];
  if (same(want, orderOf(layout))) return layout;
  const from = firstRow(layout);
  const end = layoutRows(layout.filter((block) => block.id !== id));
  // First the small way: in the other's place, which moves down.
  const near = put(layout, id, { x: at?.x ?? mine.x, y: (at?.y ?? end) - from, w: mine.w, h: mine.h });
  if (near !== null && same(want, orderOf(near))) return near;
  // Else a row of its own, and everything that comes after it lower by as much.
  const earlier = layout.filter((block) => others.indexOf(block.id) >= 0 && others.indexOf(block.id) < cut);
  const later = layout.filter((block) => others.indexOf(block.id) >= cut);
  const moved = { ...mine, y: at?.y ?? end };
  for (;;) {
    const hit = earlier.find((each) => meet(each, moved) || (each.y === moved.y && each.x >= moved.x));
    if (hit === undefined) break;
    moved.y = hit.y + hit.h;
  }
  const by = later.length === 0 ? 0 : Math.max(0, moved.y + moved.h - Math.min(...later.map((block) => block.y)));
  const next = allowed([...earlier, moved, ...later.map((block) => ({ ...block, y: block.y + by }))]);
  return next !== null && same(want, orderOf(next)) ? next : null;
}

/** One place earlier or later among the blocks under the head. */
export function step(layout: ProfileLayout, id: string, by: -1 | 1): ProfileLayout | null {
  const order = underHead(layout).map((block) => block.id);
  const at = order.indexOf(id);
  if (at === -1) return null;
  if (by === -1) return at === 0 ? null : before(layout, id, order[at - 1]);
  return at === order.length - 1 ? null : before(layout, order[at + 1], id);
}

/** The three sizes LARGER and SMALLER go through; a corner pulled by hand may be anything between. */
const SIZES: Partial<Record<ProfileBlockKind, readonly (readonly [number, number])[]>> = {
  wire: [[6, 1], [12, 1], [12, 2]],
  comments: [[4, 5], [6, 8], [12, 10]],
  tags: [[4, 4], [6, 5], [8, 8]],
  bio: [[4, 4], [6, 6], [8, 10]],
  board: [[4, 3], [6, 7], [12, 10]],
  letters: [[4, 3], [6, 5], [12, 8]],
  playlists: [[4, 3], [6, 5], [12, 8]],
  room: [[8, 9], [12, 9], [12, 14]],
  textbox: [[4, 4], [6, 6], [12, 8]],
  frame: [[3, 6], [5, 9], [8, 14]],
  showcase: [[6, 9], [12, 9], [12, 14]],
};
const areaOf = ({ w, h }: { w: number; h: number }) => w * h;
/** Which of the three sizes a block is nearest to, from below: 1, 2 or 3. */
export function sizeOf(block: ProfileLayoutBlock): 1 | 2 | 3 {
  const sizes = SIZES[block.kind] ?? [];
  return Math.max(1, sizes.filter(([w, h]) => w * h <= areaOf(block)).length) as 1 | 2 | 3;
}
export function resize(layout: ProfileLayout, id: string, by: -1 | 1): ProfileLayout | null {
  const block = underHead(layout).find((each) => each.id === id);
  const sizes = block === undefined ? [] : (SIZES[block.kind] ?? []);
  if (block === undefined) return null;
  const next = by === 1 ? sizes.find(([w, h]) => w * h > areaOf(block)) : [...sizes].reverse().find(([w, h]) => w * h < areaOf(block));
  return next === undefined ? null : put(layout, id, { ...block, w: next[0], h: next[1] });
}

/** What can still be put on the page, of the kinds offered. */
export const canAdd = (layout: ProfileLayout, offered: readonly ProfileBlockKind[]): ProfileBlockKind[] => kindsNotPlaced(layout).filter((kind) => !HEAD.includes(kind) && offered.includes(kind));

/** One more block, under everything else, in its middle size; on a page that is nearly full in its small one, or wherever that fits. */
export function add(layout: ProfileLayout, kind: ProfileBlockKind): { layout: ProfileLayout; id: string } | null {
  if (layout.length >= PROFILE_GRID.maxBlocks) return null;
  // (Only its name and what it starts with are asked here, beside the others of its kind: where it stands is said below.)
  const made = placeBlock(layout.filter((block) => block.kind === kind), kind);
  const fresh = made?.find((block) => !layout.some((each) => each.id === block.id));
  if (fresh === undefined) return null;
  const [small, middle] = SIZES[kind] ?? [[fresh.w, fresh.h], [fresh.w, fresh.h]];
  for (const [w, h] of [middle, small]) {
    const next = allowed([...layout, { ...fresh, x: 0, y: layoutRows(layout), w, h }]);
    if (next !== null) return { layout: next, id: fresh.id };
  }
  const [w, h] = small;
  for (let y = firstRow(layout); y + h <= PROFILE_GRID.maxRows; y += 1) {
    for (let x = 0; x + w <= WIDE; x += 1) {
      const next = allowed([...layout, { ...fresh, x, y, w, h }]);
      if (next !== null) return { layout: next, id: fresh.id };
    }
  }
  return null;
}

export const takeOff = (layout: ProfileLayout, id: string): ProfileLayout | null => allowed(removeBlock(layout, id));

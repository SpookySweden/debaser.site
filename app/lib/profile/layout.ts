/**
 * The profile as blocks (SPEC-profile-pages.md, part 1; R1205-11).
 *
 * A profile page is a set of blocks placed on a grid of 12 columns and fixed-height rows. The owner leaves as
 * much empty space as they like: nothing packs upward, so a gap stays a gap and the background shows through it
 * (Luke, 2026-12-05: "Free grid (Recommended)"). This file is the one place that knows the block kinds, how big
 * each may be, the default arrangement, what a valid layout is and the order a layout is read in. It draws
 * nothing: `app/components/ProfileBlocks.tsx` draws a layout, and (push 2) `ProfileLayoutEditor.tsx` edits one.
 *
 * Pure and dependency-free, so the check (`Temp/check-profile-blocks.cjs`), the page, the editor and the
 * repositories all read the same rules.
 */

/** The grid every layout is placed on. */
export const PROFILE_GRID = {
  /** Columns across the page. */
  columns: 12,
  /** A row's height in the spacing scale (`--spacing` x 10 = 40 px), and the gap between cells (x 2 = 8 px). */
  rowSpacing: 10,
  gapSpacing: 2,
  /** How tall a page may grow, in rows (about 2400 px), so a page cannot grow forever. */
  maxRows: 60,
  /** How many blocks a page may hold. */
  maxBlocks: 24,
  /**
   * Below this many pixels of page width the blocks stack in one column, in reading order (globals.css, the
   * `profile-page` container query, which must say the same number). The SPEC said "about 900"; 820 keeps the grid
   * on a 1280-wide screen with the side panel open (its page is about 880 wide), where a 3-column PICTURE still
   * holds the 176 px drawing.
   */
  stackBelow: 820,
} as const;

/** Every kind of block a profile can hold. */
export type ProfileBlockKind =
  | 'name'
  | 'picture'
  | 'song'
  | 'wire'
  | 'comments'
  | 'tags'
  | 'bio'
  | 'board'
  | 'letters'
  | 'playlists'
  | 'room';

/** What the rules know about one kind. Sizes are in grid cells: `w` columns, `h` rows. */
export type ProfileBlockSpec = {
  /** Its name on its title line and on the editor's + BLOCK list. */
  label: string;
  min: { w: number; h: number };
  max: { w: number; h: number };
  /**
   * Always on the page: it can be moved, never removed or covered. Only the NAME CARD, because it carries REPORT
   * and BLOCK, which must always be reachable (SPEC part 1, "Blocks at first").
   */
  required?: boolean;
};

export const PROFILE_BLOCKS: Record<ProfileBlockKind, ProfileBlockSpec> = {
  // At least 3 rows: its title line, the comment menu, the country and the status line need them.
  name: { label: 'NAME CARD', min: { w: 4, h: 3 }, max: { w: 12, h: 6 }, required: true },
  picture: { label: 'PICTURE', min: { w: 2, h: 4 }, max: { w: 6, h: 14 } },
  song: { label: 'SONG', min: { w: 3, h: 3 }, max: { w: 12, h: 14 } },
  wire: { label: 'COMMENT WIRE', min: { w: 3, h: 1 }, max: { w: 12, h: 2 } },
  comments: { label: 'COMMENTS', min: { w: 3, h: 2 }, max: { w: 12, h: 16 } },
  tags: { label: 'TAGS', min: { w: 2, h: 2 }, max: { w: 8, h: 12 } },
  bio: { label: 'BIO', min: { w: 2, h: 2 }, max: { w: 8, h: 10 } },
  board: { label: 'BOARD ACTIVITY', min: { w: 3, h: 2 }, max: { w: 12, h: 16 } },
  letters: { label: 'LETTERS', min: { w: 3, h: 2 }, max: { w: 12, h: 12 } },
  playlists: { label: 'PLAYLISTS', min: { w: 3, h: 2 }, max: { w: 12, h: 12 } },
  // The room needs width: its characters walk across it.
  room: { label: 'ROOM', min: { w: 8, h: 4 }, max: { w: 12, h: 14 } },
};

export const PROFILE_BLOCK_KINDS = Object.keys(PROFILE_BLOCKS) as ProfileBlockKind[];

/** One block placed on the grid: its top-left cell (`x` column, `y` row, both from 0) and its size in cells. */
export type ProfileLayoutBlock = {
  /** Unique within the layout. Today's kinds appear once each, so the kind is the id. */
  id: string;
  kind: ProfileBlockKind;
  x: number;
  y: number;
  w: number;
  h: number;
};

export type ProfileLayout = ProfileLayoutBlock[];

/**
 * The page nobody has arranged (every profile until its owner saves a layout): today's page, opened out
 * (SPEC part 1, "The default layout"). The NAME CARD top left, the PICTURE under it and the SONG beside it, the WIRE
 * across under both; TAGS and BIO in the right-hand column with a gap between; BOARD ACTIVITY, COMMENTS, LETTERS and
 * PLAYLISTS in two columns with a gutter of empty space between them; the ROOM across the foot. Gaps are left on
 * purpose: they are where the background shows.
 */
export const DEFAULT_PROFILE_LAYOUT: ProfileLayout = [
  { id: 'name', kind: 'name', x: 0, y: 0, w: 7, h: 4 },
  { id: 'tags', kind: 'tags', x: 8, y: 0, w: 4, h: 4 },
  { id: 'picture', kind: 'picture', x: 0, y: 5, w: 3, h: 8 },
  { id: 'song', kind: 'song', x: 3, y: 5, w: 5, h: 8 },
  { id: 'bio', kind: 'bio', x: 8, y: 6, w: 4, h: 4 },
  { id: 'wire', kind: 'wire', x: 0, y: 14, w: 8, h: 1 },
  { id: 'board', kind: 'board', x: 0, y: 16, w: 5, h: 4 },
  { id: 'comments', kind: 'comments', x: 7, y: 16, w: 5, h: 6 },
  { id: 'letters', kind: 'letters', x: 0, y: 21, w: 5, h: 4 },
  { id: 'playlists', kind: 'playlists', x: 7, y: 23, w: 5, h: 4 },
  // Room for a tall character and an open speech bubble over it (ProfileRoom sizes its stage to them).
  { id: 'room', kind: 'room', x: 0, y: 28, w: 12, h: 9 },
];

/**
 * The order a layout is read in: top to bottom, then left to right. It is the order the blocks are written into
 * the page, so a screen reader, the keyboard's Tab and the stacked one-column page (a narrow window, the phone) all
 * follow it, while the grid places each block where its owner put it.
 */
export function readingOrder(layout: ProfileLayout): ProfileLayout {
  return [...layout].sort((a, b) => a.y - b.y || a.x - b.x || a.id.localeCompare(b.id));
}

/** How many rows a layout reaches down to: the grid's height. */
export function layoutRows(layout: ProfileLayout): number {
  return layout.reduce((rows, block) => Math.max(rows, block.y + block.h), 0);
}

function overlaps(a: ProfileLayoutBlock, b: ProfileLayoutBlock): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

const isWhole = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value);

export type LayoutCheck = { ok: true; layout: ProfileLayout } | { ok: false; problems: string[] };

/**
 * Whether something is a layout the page may draw, and if not, every reason why. Accepts anything (a stored
 * value can be any shape) and returns a clean copy that holds only the known fields.
 *
 * Refused: not a list; more than 24 blocks; an unknown kind; a duplicated id; a kind placed twice (every kind is
 * single today); a block outside the 12 columns or below row 60; a size outside its kind's smallest and largest;
 * two blocks overlapping; and a layout without exactly one NAME CARD.
 */
export function checkLayout(value: unknown): LayoutCheck {
  if (!Array.isArray(value)) return { ok: false, problems: ['not a list of blocks'] };
  const problems: string[] = [];
  if (value.length > PROFILE_GRID.maxBlocks) problems.push(`more than ${PROFILE_GRID.maxBlocks} blocks`);

  const layout: ProfileLayout = [];
  const ids = new Set<string>();
  const kinds = new Set<ProfileBlockKind>();

  value.forEach((raw: unknown, index) => {
    const at = `block ${index + 1}`;
    if (typeof raw !== 'object' || raw === null) {
      problems.push(`${at} is not a block`);
      return;
    }
    const entry = raw as Record<string, unknown>;
    const kind = entry.kind;
    // Its own names only: `in` would also let `constructor` or `toString` through, and the page would throw.
    if (typeof kind !== 'string' || !Object.prototype.hasOwnProperty.call(PROFILE_BLOCKS, kind)) {
      problems.push(`${at} has an unknown kind`);
      return;
    }
    const spec = PROFILE_BLOCKS[kind as ProfileBlockKind];
    const id = typeof entry.id === 'string' && entry.id.length > 0 && entry.id.length <= 40 ? entry.id : null;
    if (id === null) problems.push(`${at} has no id`);
    else if (ids.has(id)) problems.push(`${at} repeats the id ${id}`);
    if (kinds.has(kind as ProfileBlockKind)) problems.push(`${spec.label} is placed twice`);

    const { x, y, w, h } = entry;
    if (!isWhole(x) || !isWhole(y) || !isWhole(w) || !isWhole(h)) {
      problems.push(`${spec.label} has no whole-cell place and size`);
      return;
    }
    if (x < 0 || y < 0 || x + w > PROFILE_GRID.columns || y + h > PROFILE_GRID.maxRows) {
      problems.push(`${spec.label} is outside the grid`);
    }
    if (w < spec.min.w || h < spec.min.h) problems.push(`${spec.label} is smaller than it may be`);
    if (w > spec.max.w || h > spec.max.h) problems.push(`${spec.label} is bigger than it may be`);

    if (id !== null) ids.add(id);
    kinds.add(kind as ProfileBlockKind);
    layout.push({ id: id ?? `${kind}-${index}`, kind: kind as ProfileBlockKind, x, y, w, h });
  });

  for (let i = 0; i < layout.length; i += 1) {
    for (let j = i + 1; j < layout.length; j += 1) {
      if (overlaps(layout[i], layout[j])) {
        problems.push(`${PROFILE_BLOCKS[layout[i].kind].label} overlaps ${PROFILE_BLOCKS[layout[j].kind].label}`);
      }
    }
  }

  for (const kind of PROFILE_BLOCK_KINDS) {
    if (PROFILE_BLOCKS[kind].required === true && !kinds.has(kind)) {
      problems.push(`the ${PROFILE_BLOCKS[kind].label} is missing`);
    }
  }

  return problems.length === 0 ? { ok: true, layout } : { ok: false, problems };
}

/* The editor's moves (push 2, `ProfileLayoutEditor.tsx`). Pure, so the check tests them without a browser. */

/** Whether two layouts place the same blocks in the same places, whatever order they were listed in. */
export function sameLayout(a: ProfileLayout, b: ProfileLayout): boolean {
  const key = (layout: ProfileLayout) =>
    JSON.stringify(readingOrder(layout).map(({ id, kind, x, y, w, h }) => [id, kind, x, y, w, h]));
  return key(a) === key(b);
}

/** The kinds a layout leaves off, in the order the + BLOCK list shows them. */
export function kindsNotPlaced(layout: ProfileLayout): ProfileBlockKind[] {
  return PROFILE_BLOCK_KINDS.filter((kind) => !layout.some((block) => block.kind === kind));
}

/**
 * The layout with one more block, put at the first free place reading top to bottom, then left to right: its size
 * on the default layout if that fits anywhere, else its smallest. `null` when the page has no room for it.
 */
export function placeBlock(layout: ProfileLayout, kind: ProfileBlockKind): ProfileLayout | null {
  if (layout.some((block) => block.kind === kind) || layout.length >= PROFILE_GRID.maxBlocks) return null;
  const usual = DEFAULT_PROFILE_LAYOUT.find((block) => block.kind === kind);
  const sizes = [usual === undefined ? null : { w: usual.w, h: usual.h }, PROFILE_BLOCKS[kind].min].filter(
    (size): size is { w: number; h: number } => size !== null,
  );
  for (const { w, h } of sizes) {
    for (let y = 0; y + h <= PROFILE_GRID.maxRows; y += 1) {
      for (let x = 0; x + w <= PROFILE_GRID.columns; x += 1) {
        const candidate: ProfileLayoutBlock = { id: kind, kind, x, y, w, h };
        if (!layout.some((block) => overlaps(block, candidate))) return [...layout, candidate];
      }
    }
  }
  return null;
}

/** A step for the MOVE and SIZE keys: one cell left, right, up or down, or one cell wider, narrower, taller, shorter. */
export type LayoutNudge = { dx?: number; dy?: number; dw?: number; dh?: number };

/**
 * The layout with one block moved or resized by a step, or `null` when the step would break the rules (off the grid,
 * onto another block, past its kind's sizes). Nothing else moves: a gap stays a gap.
 */
export function nudgeBlock(layout: ProfileLayout, id: string, nudge: LayoutNudge): ProfileLayout | null {
  const next = layout.map((block) =>
    block.id === id
      ? { ...block, x: block.x + (nudge.dx ?? 0), y: block.y + (nudge.dy ?? 0), w: block.w + (nudge.dw ?? 0), h: block.h + (nudge.dh ?? 0) }
      : block,
  );
  return checkLayout(next).ok ? next : null;
}

/** The layout without one block (its content is kept; only its place goes). The NAME CARD cannot be taken off. */
export function removeBlock(layout: ProfileLayout, id: string): ProfileLayout {
  return layout.filter((block) => block.id !== id || PROFILE_BLOCKS[block.kind].required === true);
}

/**
 * How big a stored layout and look may be, in bytes of JSON. The database refuses 16 KB and 4 KB
 * (20261205115353_profile_pages.sql) and counts its own spelling of the JSON, which adds a space after every colon and
 * comma; these caps sit well under that, so a save the page allows is never refused there.
 */
export const MAX_LAYOUT_BYTES = 12_000;
export const MAX_LOOK_BYTES = 3_000;

const jsonBytes = (value: unknown): number => new TextEncoder().encode(JSON.stringify(value)).length;

/**
 * Why a layout may not be saved, in the store's own words, or `undefined` when it may. `null` (back to the default)
 * may always be saved. Both repositories ask this before they store anything, so a hand-written request cannot store
 * a layout the page would refuse to draw.
 */
export function layoutSaveProblem(layout: unknown): string | undefined {
  if (layout === null) return undefined;
  const checked = checkLayout(layout);
  if (!checked.ok) return `THAT LAYOUT CANNOT BE SAVED: ${checked.problems[0].toUpperCase()}.`;
  if (jsonBytes(checked.layout) > MAX_LAYOUT_BYTES) return 'THAT LAYOUT IS TOO BIG TO SAVE.';
  return undefined;
}

/** Why a look may not be saved, or `undefined`. Its names are settled in push 3; here only its shape and size. */
export function lookSaveProblem(look: unknown): string | undefined {
  if (look === null) return undefined;
  if (typeof look !== 'object' || Array.isArray(look)) return 'THAT LOOK CANNOT BE SAVED.';
  if (jsonBytes(look) > MAX_LOOK_BYTES) return 'THAT LOOK IS TOO BIG TO SAVE.';
  return undefined;
}

/** A stored layout read back: the clean copy when the rules accept it, else `null` (the page draws the default). */
export function storedLayout(value: unknown): ProfileLayout | null {
  if (value === null || value === undefined) return null;
  const checked = checkLayout(value);
  return checked.ok ? checked.layout : null;
}

/**
 * The layout a page draws: the stored one when it is valid, otherwise the default. Nothing stored (every profile
 * until push 2, and every profile whose owner never saved one) means the default; a stored layout the rules refuse
 * (written by an older version, or by hand) falls back to it too rather than drawing a broken page.
 */
export function layoutOrDefault(stored: unknown): ProfileLayout {
  if (stored === null || stored === undefined) return DEFAULT_PROFILE_LAYOUT;
  const checked = checkLayout(stored);
  return checked.ok ? checked.layout : DEFAULT_PROFILE_LAYOUT;
}

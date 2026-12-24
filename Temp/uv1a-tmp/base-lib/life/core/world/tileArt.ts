// How the tiles of the infinite world look from above (docs/MASTER_PLAN.md step 31; settings in `view` in
// public/data/generation.json): a sheet of 16x16 frames, a row per look and a column per kind of marking. No imports, so
// the game and the art script (run with --tiles) draw the very same picture from it.

export type TileLook = { base: string; mark: string };
export type TileViewData = {
  sheet: string; // the picture's name in public/assets (optional art: without it, the game draws this same sheet)
  looks: Record<string, TileLook>; // a biome's id, or a surface's (water, river, rock): that frame's colours
  marks: [number, number][][]; // the pixels (x, y) in the mark colour, one list per column of the sheet
  odds: number[]; // which column a tile shows: a place picks one of these, so the same number twice is twice as likely
  featureLooks: Record<string, string>; // a feature whose picture isn't called what it is (lake_fish)
  names: Record<string, string>; // the look's word in the hover box
  numbers: string; // the hover box's second line
};

const SIZE = 16;

// A tile's look: what it's made of if that isn't plain land, else its biome.
export const lookOf = (tile: { surface: string; biome: string }): string => (tile.surface === 'land' ? tile.biome : tile.surface);

// A whole number from a place, always the same for the same place.
export function placeRoll(x: number, y: number): number {
  let h = Math.imul(x | 0, 73856093) ^ Math.imul(y | 0, 19349663);
  h = Math.imul(h ^ (h >>> 13), 0x5bd1e995);
  return (h ^ (h >>> 15)) >>> 0;
}

// Where a tile's feature stands, in world pixels from the plane's origin: a little way across its tile, always the same
// for the same place. (The tile view draws it there, and a settlement's real food spot is there: Sites.ts.)
export function featureSpot(tx: number, ty: number): { x: number; y: number } {
  const roll = placeRoll(tx + 1, ty - 1);
  return { x: tx * 16 + 4 + (roll % 9), y: ty * 16 + 16 - ((roll >>> 4) % 5) };
}

// The frame a tile shows on the sheet. The markings go by its place, so it always shows the same one.
export function frameOf(view: TileViewData, look: string, x: number, y: number): number {
  const row = Object.keys(view.looks).indexOf(look);
  return Math.max(0, row) * view.marks.length + view.odds[placeRoll(x, y) % view.odds.length];
}

// The sheet's size, in pixels.
export const sheetSize = (view: TileViewData) => ({ w: view.marks.length * SIZE, h: Object.keys(view.looks).length * SIZE });

// The sheet, as a colour for every pixel: rows[y][x].
export function tileSheet(view: TileViewData): string[][] {
  const { w, h } = sheetSize(view);
  const rows = Array.from({ length: h }, () => new Array<string>(w).fill(''));
  Object.values(view.looks).forEach((look, r) =>
    view.marks.forEach((marks, c) => {
      for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) rows[r * SIZE + y][c * SIZE + x] = look.base;
      for (const [x, y] of marks) rows[r * SIZE + y][c * SIZE + x] = look.mark;
    }),
  );
  return rows;
}

/**
 * The still picture of a person's character beside their name (SPEC-character-everywhere.md, Luke's "Still portrait"):
 * one frame of the strip their own browser baked from their hand-built character, like a profile photo. The companion
 * and the ROOM keep the only living copy (Luke, 2026-11-22: one of each character on screen). Pure, so the check reads
 * it the same way the page does. Nothing here draws: it only says which cell of the strip, and how big.
 */
import { cellAt, readSheetAndAge, type CharacterSheet } from './sheet';

export type PortraitFrame = {
  sheet: CharacterSheet;
  motion: 'idle';
  /** The cell of the strip shown, and where it sits in the strip, in blocks. */
  index: number;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Baked before the newer motions: it still has an idle frame (idle is in every strip ever baked). */
  stale: boolean;
};

/** The first tick of the character's IDLE, from a sheet as read back from the store. A sheet that doesn't hold gives none. */
export function stillFrame(value: unknown): PortraitFrame | null {
  const read = readSheetAndAge(value);
  if (read === null) return null;
  const { sheet, stale } = read;
  const index = sheet.motions.idle.ticks[0];
  const at = cellAt(sheet, index);
  return { sheet, motion: 'idle', index, x: at.x, y: at.y, w: sheet.cell.w, h: sheet.cell.h, stale };
}

/**
 * How the frame sits in the reserved square of `box` screen pixels: whole pixels a block (never below one), the figure
 * from its head row to the row it stands on as tall as fits, its feet on the square's floor, centred across. The cell can
 * be wider than the figure (one box covers every motion's reach), so the square crops its sides.
 */
export function portraitFit(sheet: CharacterSheet, box: number): { scale: number; left: number; top: number } {
  const rows = Math.max(1, sheet.floor - sheet.head + 1);
  const scale = Math.max(1, Math.floor(box / rows));
  return {
    scale,
    left: Math.round((box - sheet.cell.w * scale) / 2),
    top: box - (sheet.floor + 1) * scale,
  };
}

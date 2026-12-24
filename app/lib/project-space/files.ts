/**
 * A project's pictures: what may go up, where it is filed, and the small copy made in the browser. The database's
 * storage rules hold the same shape (change A: `<project>/<concepts|gallery|cover>/<random>.<ext>`).
 */

export const PROJECT_FILES_BUCKET = 'project-files';

/** The types a picture may be, and the ending each is filed under. */
export const PICTURE_ENDINGS: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' };
export const PICTURE_ACCEPT = Object.keys(PICTURE_ENDINGS).join(',');
export const PICTURE_MAX_BYTES = 10 * 1024 * 1024;
/** The longest side of the small copy a grid and a cover show. */
export const THUMB_EDGE = 480;

export type PictureFolder = 'concepts' | 'gallery' | 'cover';

/** Why this file can't go up, in plain words, or null where it can. */
export function pictureRefusal(file: { type: string; size: number }): string | null {
  if (PICTURE_ENDINGS[file.type] === undefined) return 'PNG, JPG, WEBP OR GIF ONLY.';
  if (file.size > PICTURE_MAX_BYTES) return 'A PICTURE IS 10 MB AT MOST.';
  return null;
}

export function picturePath(projectId: string, folder: PictureFolder, type: string): string {
  return `${projectId}/${folder}/${globalThis.crypto.randomUUID()}.${PICTURE_ENDINGS[type]}`;
}

/**
 * The small copy: at most `THUMB_EDGE` on its longest side, and never bigger than the original. A moving GIF's copy
 * stands still; opening it shows the original, moving. Browser only.
 */
export async function smallCopy(file: Blob): Promise<Blob> {
  const why = pictureRefusal(file);
  if (why !== null) throw new Error(why);
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (bitmap === null) throw new Error('THAT FILE DID NOT OPEN AS A PICTURE.');

  const scale = Math.min(1, THUMB_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d');
  if (context === null) throw new Error('THIS BROWSER COULD NOT SHRINK THE PICTURE.');
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  // WEBP keeps see-through parts and is small; a browser that can't write it answers with a PNG.
  const small = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.82));
  if (small === null || PICTURE_ENDINGS[small.type] === undefined) throw new Error('THIS BROWSER COULD NOT SHRINK THE PICTURE.');
  return small;
}

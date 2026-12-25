/**
 * A project's files: what may go up and where it is filed; for a picture, the small copy made in the browser. The
 * database's storage rules hold the same shape (change A: `<project>/<concepts|gallery|music|cover>/<random>.<ext>`).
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

/** The types a song may be, and the ending each is filed under (the storage folder's own list). */
export const SOUND_ENDINGS: Record<string, string> = {
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/ogg': 'ogg',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/flac': 'flac',
  'audio/x-flac': 'flac',
};
export const SOUND_ACCEPT = Object.keys(SOUND_ENDINGS).join(',');
export const SOUND_MAX_BYTES = 20 * 1024 * 1024;

export function soundRefusal(file: { type: string; size: number }): string | null {
  if (SOUND_ENDINGS[file.type] === undefined) return 'MP3, M4A, OGG, WAV OR FLAC ONLY.';
  if (file.size > SOUND_MAX_BYTES) return 'A SONG IS 20 MB AT MOST.';
  return null;
}

export function soundPath(projectId: string, type: string): string {
  return `${projectId}/music/${globalThis.crypto.randomUUID()}.${SOUND_ENDINGS[type]}`;
}

/** How long a song runs, in seconds, or null where this browser can't say. Browser only. */
export function soundLength(file: Blob): Promise<number | null> {
  return new Promise((resolve) => {
    const audio = new Audio();
    const address = URL.createObjectURL(file);
    const done = (seconds: number | null) => {
      window.clearTimeout(timer);
      URL.revokeObjectURL(address);
      resolve(seconds);
    };
    const timer = window.setTimeout(() => done(null), 8000);
    audio.onloadedmetadata = () => done(Number.isFinite(audio.duration) && audio.duration <= 86400 ? audio.duration : null);
    audio.onerror = () => done(null);
    audio.preload = 'metadata';
    audio.src = address;
  });
}

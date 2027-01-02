/**
 * Half a minute of a song, heard from Apple: wherever it can be heard there is a link to that very song there (`AppleBox.tsx`).
 * The song's number stands behind the sound's address, after a `#`, which a browser keeps to itself: so it goes wherever the address
 * goes, and a profile needs no place of its own for it. The address of the link is made here, never taken from what was kept.
 */
const SOUND = /^https:\/\/[a-z0-9-]+\.itunes\.apple\.com\/[^#]+/;
const NUMBER = /#apple=(\d{1,15})$/;

export const withAppleSong = (src: string, id: number | undefined): string => (id !== undefined && Number.isSafeInteger(id) && id > 0 && SOUND.test(src) && !src.includes('#') ? `${src}#apple=${id}` : src);

/** Whether this sound is Apple's. */
export const isAppleSound = (src: string): boolean => SOUND.test(src);

/** The song's number at Apple, or null for any other sound. */
export const appleSongNumber = (src: string | null): string | null => (src === null || !isAppleSound(src) ? null : (NUMBER.exec(src)?.[1] ?? null));

/** The song's own page at Apple, or null for any other sound. */
export function appleSongPage(src: string | null): string | null {
  const id = appleSongNumber(src);
  return id === null ? null : `https://music.apple.com/gb/song/${id}`;
}

/** A chapter or page number as the comic's desktop pages read it (`app/comic/[chapter]/page.tsx`): 1 to 4 digits, or null. */
export function comicNumber(value: string): number | null {
  return /^\d{1,4}$/.test(value) ? Number(value) : null;
}

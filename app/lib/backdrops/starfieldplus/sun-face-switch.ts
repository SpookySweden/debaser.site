/**
 * SUNS UP CLOSE (`sun-face.ts`), its switch by itself, so that a page can read it without carrying the faces. Off: every picture is as it was (`quiet.ts`). An address with `?faces=1` turns it on for that tab, for OMEGA alone.
 */
export const SUN_FACE = { on: false as boolean };
export const facesAsked = (search: string): boolean => new URLSearchParams(search).get('faces') === '1';

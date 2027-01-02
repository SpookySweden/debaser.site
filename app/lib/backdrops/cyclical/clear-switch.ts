/** ONE SUN TO READ (`clear-look.ts`), its switch by itself, so that a page can read it without carrying the suns. Off: every picture is as it was. An address says it for its own tab: `?clear=1`. */
export const CLEAR = { on: false as boolean };
export const clearAsked = (search: string): boolean => new URLSearchParams(search).get('clear') === '1';

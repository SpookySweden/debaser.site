/**
 * LOOK BACK (docs/lanes/look-back/REPORT.md): the sky behind OMEGA's map has a distance, so each faint far galaxy is seen as it was when its light set off. ONE switch, `LOOK_BACK.on`, off: every picture is as it always was.
 * An address with `?lookback=1` turns it on for that tab. The law: `cyclical/looking-back.ts`. (Here by itself, so that the page asks for the key without the law.)
 */
export const LOOK_BACK = { on: false as boolean }; /* REAL A15 */
export const lookBackAsked = (search: string): boolean => new URLSearchParams(search).get('lookback') === '1';

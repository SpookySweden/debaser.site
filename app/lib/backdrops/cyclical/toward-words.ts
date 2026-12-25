import { journeyKey } from '../journey-asked';

/**
 * FROM THE ROPE TO ONE GALAXY (docs/lanes/rope-to-galaxy/BRIEF.md): rolled in past the map's last zoom the wheel goes on, a true roll at a time, till one galaxy stands whole. ONE SWITCH, `TOWARD.on`: off, not a file
 * of it is fetched and nothing is another cell. An address ending in `?journey=toward` turns it on for that tab. Its web is INTO THE ROPE's, so that is on with it.
 */
export const TOWARD = { on: false };
export const towardAsked = (search: string): boolean => TOWARD.on || journeyKey(search) !== null || new URLSearchParams(search).get('journey') === 'toward';
/** What the page tells the sky's thread. */
export const TOWARD_SAYS = { on: 'toward-on', off: 'toward-off' } as const;

import { FIELD, PLATE, PLATE_MAIN } from '../../lib/ui/controls';

/** The site's own keys and field in a size one can read from afar and hit with a thumb, at every width. */
const LARGE = 'text-heading! min-h-tap min-w-tap';
export const NOTE_KEY = `${PLATE} ${LARGE}`;
export const NOTE_KEY_MAIN = `${PLATE_MAIN} ${LARGE}`;
export const NOTE_FIELD = `${FIELD} text-heading! min-h-tap max-sm:p-1.5!`;

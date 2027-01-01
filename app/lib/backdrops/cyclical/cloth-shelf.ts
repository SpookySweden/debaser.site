import path from 'node:path';
import { DEFAULT_BUILDS_DIR } from '../../leaguebot/builds/builds-store';

/**
 * Where the woven cloths lie on SERVER: beside the site, never in the repo (they are large, and made by Temp/WEB-LIVE/pack.py).
 * The folder stands beside FIND A BUILD's; `OMEGA_CLOTH_DIR` names another (a laptop, a test). Server-side only.
 */
export const clothDir = (): string => process.env.OMEGA_CLOTH_DIR || path.win32.join(path.win32.dirname(DEFAULT_BUILDS_DIR), 'web-cloths');

const CLOTH = /^\d{1,3}-\d{1,3}$/;
const FILE = /^(?:cloth\.json|(?:start|blocks|\d-\d-\d{1,3}-\d{1,3}|\d-stars-\d{1,3}-\d{1,3})\.bin)$/;

/** The file behind an address, or null for anything that is not one of a cloth's own. */
export function clothFile(cloth: string, name: string, dir = clothDir()): string | null {
  return CLOTH.test(cloth) && FILE.test(name) ? path.join(/* turbopackIgnore: true */ dir, cloth, name) : null;
}

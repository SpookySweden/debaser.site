import path from 'node:path';
import { DEFAULT_BUILDS_DIR } from '../../leaguebot/builds/builds-store';

/**
 * Where THE WHOLE's files lie on SERVER (`whole-body.ts` asks for them, `Temp/WHOLE-UNIVERSE/all.cjs` makes them): beside the site, never in the repo, as the woven cloths do (`cloth-shelf.ts`). `<version>/<universe>.whole`.
 * `OMEGA_WHOLE_DIR` names another folder (a test). Server-side only.
 */
export const wholeDir = (): string => process.env.OMEGA_WHOLE_DIR || path.win32.join(path.win32.dirname(DEFAULT_BUILDS_DIR), 'web-wholes');

const VERSION = /^\d{1,3}$/;
const FILE = /^\d{1,7}\.whole$/;

/** The file behind an address, or null for anything that is none of them. */
export function wholeFile(version: string, name: string, dir = wholeDir()): string | null {
  return VERSION.test(version) && FILE.test(name) ? path.join(/* turbopackIgnore: true */ dir, version, name) : null;
}

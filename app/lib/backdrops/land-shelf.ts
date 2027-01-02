import path from 'node:path';
import { DEFAULT_BUILDS_DIR } from '../leaguebot/builds/builds-store';

/**
 * Where prepared lands lie on SERVER: beside the site and beside the woven cloths (`cyclical/cloth-shelf.ts`), never in the repo (they are large).
 * `OMEGA_LAND_DIR` names another folder (a laptop, a test). Server-side only.
 */
export const landDir = (): string => process.env.OMEGA_LAND_DIR || path.win32.join(path.win32.dirname(DEFAULT_BUILDS_DIR), 'web-lands');

const LAND = /^[a-z]{1,16}-\d{1,3}$/;
const FILE = /^(?:ball|far|low|map|middle|near(?:-\d{1,2})?|paper|shares|small|stands|things)\.bin$/;

/** The file behind an address, or null for anything that is not one of a land's own. */
export function landFile(land: string, name: string, dir = landDir()): string | null {
  return LAND.test(land) && FILE.test(name) ? path.join(/* turbopackIgnore: true */ dir, land, name) : null;
}

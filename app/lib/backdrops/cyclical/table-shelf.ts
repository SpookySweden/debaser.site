import { join, win32 } from 'node:path';
import { DEFAULT_BUILDS_DIR } from '../../leaguebot/builds/builds-store';
import { CYCLE_EPOCH } from './cycle';
import { KEPT, TABLE_VERSION, TABLED } from './true-map';

/**
 * Where THE TRUE MAP's tables lie on SERVER (`true-map.ts` says what one is): beside the woven cloths, never in the repo. Made ahead, put here and cleared again by `scripts/omega-tables.cjs`, and by nothing else.
 * `OMEGA_TABLES_DIR` names another folder (a test). Server-side only.
 */
export const tablesDir = (): string => process.env.OMEGA_TABLES_DIR || win32.join(win32.dirname(DEFAULT_BUILDS_DIR), 'web-tables');

const VERSION = /^[1-9]\d{0,2}$/;
const UNIVERSE = /^[1-9]\d{0,6}$/;

/** Whether universe `n` may have a table at the moment `now`: it runs at one of the CYCLEs in `TABLED` within a day before it or two after (and some hours to spare), or is one kept for looking. */
const HOURS = { back: 30, ahead: 54 };
const inSpan = (n: number, now: number): boolean => KEPT.includes(n) || TABLED.some((minutes) => {
  const at = (now - CYCLE_EPOCH) / 60_000;
  return n > (at - HOURS.back * 60) / minutes - 1 && n < (at + HOURS.ahead * 60) / minutes;
});

/** The file behind an address, or null for anything that cannot be a table's: only a version there has been, only a whole number of now. */
export const tableFile = (version: string, universe: string, now: number, dir = tablesDir()): string | null => (VERSION.test(version) && Number(version) <= TABLE_VERSION && UNIVERSE.test(universe) && inSpan(Number(universe), now) ? join(/* turbopackIgnore: true */ dir, version, `${universe}.tmap`) : null);

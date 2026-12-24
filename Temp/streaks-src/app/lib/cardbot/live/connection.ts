/**
 * LIVE's connection line (SPEC-cardbot.md, "LIVE: the connection line", push 2): what the reader in the background has
 * found, as the words the window shows and the one key that goes with them. Pure, so every state is checked without a
 * browser.
 */
import { LAUNCH_FOLDER } from './follower';

export type LiveStatus =
  /** A browser that can't pick a folder (Firefox, Safari, phones). */
  | { kind: 'unsupported' }
  /** Still looking for a kept folder. */
  | { kind: 'looking' }
  /** No folder kept for this account in this browser. */
  | { kind: 'none' }
  /** A folder is kept, and the browser wants a press before it is read again. */
  | { kind: 'ask'; picked: string }
  /** The browser couldn't start the reader. */
  | { kind: 'no-reader'; picked: string }
  | { kind: 'starting'; picked: string }
  | { kind: 'gone'; picked: string }
  | { kind: 'empty'; picked: string }
  | { kind: 'no-log'; picked: string; folder: string }
  | {
      kind: 'connected';
      picked: string;
      /** The launch folder being read (`''`: Power.log straight in the picked folder). */
      folder: string;
      size: number;
      inMatch: boolean;
      /** Matches finished in this log so far. */
      finished: number;
      /** How long Power.log has gone without growing since the reader started, in ms. */
      quietMs: number;
    };

/** How long the reader must have seen nothing new before an old newest folder is called a sign of a broken setup. */
export const QUIET_BEFORE_STALE = 60_000;

/** A launch folder's start, as the computer's own time, or null for a name that isn't one. */
export function launchStart(name: string): Date | null {
  const match = LAUNCH_FOLDER.exec(name);
  if (match === null) return null;
  const [, year, month, day, hour, minute, second] = match.map(Number);
  return new Date(year, month - 1, day, hour, minute, second);
}

const dayNumber = (date: Date) => Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);

/**
 * NO NEW LOGS SINCE (check A7): the newest launch folder is from before yesterday, and the reader has watched for a while
 * with nothing new. What a Battle.net repair that put a plain `Logs` folder back looks like from here.
 */
export function logsAreStale(folder: string, quietMs: number, now: Date): boolean {
  const start = launchStart(folder);
  return start !== null && dayNumber(now) - dayNumber(start) > 1 && quietMs >= QUIET_BEFORE_STALE;
}

export function sizeWords(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(bytes === 0 ? 0 : 1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const isoDay = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export type Key = 'CONNECT LOGS FOLDER' | 'RECONNECT';

export type Connection = {
  /** The line, in words. */
  line: string;
  /** The key beside it, if a press is what's needed. */
  key: Key | null;
  /** Which state, for the window's look and the checks. */
  state: 'unsupported' | 'looking' | 'none' | 'ask' | 'trouble' | 'waiting' | 'in-match' | 'stale';
};

const RUN_SETUP = 'RUN RUN-ME-hearthstone-logs AGAIN WITH HEARTHSTONE CLOSED';

export function connectionWords(status: LiveStatus, now: Date): Connection {
  switch (status.kind) {
    case 'unsupported':
      return { line: 'LIVE TRACKING NEEDS CHROME OR EDGE ON THE COMPUTER YOU PLAY ON.', key: null, state: 'unsupported' };
    case 'looking':
      return { line: 'LOOKING FOR YOUR LOGS FOLDER...', key: null, state: 'looking' };
    case 'none':
      return { line: 'NO LOGS FOLDER YET: PICK THE FOLDER THE GAME WRITES ITS LOGS TO.', key: 'CONNECT LOGS FOLDER', state: 'none' };
    case 'ask':
      return { line: `THE BROWSER WANTS A PRESS BEFORE IT READS ${status.picked} AGAIN.`, key: 'RECONNECT', state: 'ask' };
    case 'no-reader':
      return { line: "THIS BROWSER COULDN'T START THE LOG READER. RELOAD THE PAGE TO TRY AGAIN.", key: null, state: 'trouble' };
    case 'starting':
      return { line: `READING ${status.picked}...`, key: null, state: 'looking' };
    case 'gone':
      return { line: `CAN'T FIND ${status.picked} ANY MORE. PICK THE LOGS FOLDER AGAIN.`, key: 'CONNECT LOGS FOLDER', state: 'trouble' };
    case 'empty':
      return {
        line: `NO HEARTHSTONE LOGS IN ${status.picked} YET. START HEARTHSTONE, OR PICK Hearthstone-Logs IN YOUR HOME FOLDER.`,
        key: 'CONNECT LOGS FOLDER',
        state: 'trouble',
      };
    case 'no-log':
      return { line: `CONNECTED: ${status.folder} HAS NO Power.log. ${RUN_SETUP}, THEN START IT.`, key: null, state: 'trouble' };
    case 'connected': {
      const where = status.folder === '' ? status.picked : status.folder;
      if (!status.inMatch && logsAreStale(status.folder, status.quietMs, now)) {
        const start = launchStart(status.folder) as Date;
        return { line: `NO NEW LOGS SINCE ${isoDay(start)}: IF YOU'VE PLAYED SINCE, ${RUN_SETUP}.`, key: null, state: 'stale' };
      }
      const doing = status.inMatch ? 'IN A MATCH' : 'WAITING FOR A MATCH';
      return { line: `CONNECTED: ${where}, Power.log ${sizeWords(status.size)}, ${doing}`, key: null, state: status.inMatch ? 'in-match' : 'waiting' };
    }
  }
}

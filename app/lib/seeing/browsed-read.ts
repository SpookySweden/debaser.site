/** FROM YOUR BROWSING's reading (browsed.ts draws the cards): pulled apart so the cards can be checked without the database. */
import { readBrowserSuggests } from '../recommender/history';
import { accountHistory, ON_THE_ACCOUNT } from './account';
import type { BrowsedRow } from './browsed';
import { rowsFrom } from './history';

const HISTORY_KEY = 'debaser-seeing-history-v1:';

/** BROWSER's history as this account keeps it (on the mock site, as this browser keeps it); none while the switch is off. */
export async function readBrowsed(userId: string): Promise<{ on: boolean; rows: BrowsedRow[] }> {
  if (!(await readBrowserSuggests())) return { on: false, rows: [] };
  if (ON_THE_ACCOUNT) return { on: true, rows: (await accountHistory()) ?? [] };
  try {
    const kept = window.localStorage.getItem(HISTORY_KEY + userId);
    return { on: true, rows: kept === null ? [] : rowsFrom(JSON.parse(kept), Date.now()) };
  } catch {
    return { on: true, rows: [] };
  }
}

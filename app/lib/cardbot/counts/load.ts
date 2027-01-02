/**
 * The counted games in the browser (SPEC-cardbot.md, "The counted games"): a format's whole file, asked for once an hour at most
 * while CARDBOT is open. What is asked never says which deck or cards the reader has. The mock site reads a small made-up
 * file instead (fixtures/counts-sample.json: its numbers are nobody's games).
 */
import { CARDBOT_DATA_SOURCE } from '../cardbot-source';
import { readTable, type CountedTable } from './table';

const HOUR_MS = 60 * 60 * 1000;
const WITH_COUNTS = ['STANDARD', 'WILD', 'TWIST'];
const held = new Map<string, { at: number; table: Promise<CountedTable | null> }>();

async function fetchTable(format: string): Promise<CountedTable | null> {
  try {
    if (CARDBOT_DATA_SOURCE === 'mock') {
      const sample = readTable((await import('../fixtures/counts-sample.json')).default);
      return sample?.format === format ? sample : null;
    }
    const response = await fetch(`/api/cardbot/counts?format=${format.toLowerCase()}`);
    return response.ok ? readTable(await response.json()) : null;
  } catch {
    return null;
  }
}

/** The counted games of a format (`STANDARD`, `WILD`, `TWIST`), or null when there are none to be had. */
export function loadCounts(format: string): Promise<CountedTable | null> {
  if (!WITH_COUNTS.includes(format)) return Promise.resolve(null);
  const had = held.get(format);
  if (had && Date.now() - had.at < HOUR_MS) return had.table;
  const table = fetchTable(format);
  held.set(format, { at: Date.now(), table });
  // One that failed may be asked again in a while, by the next match.
  void table.then((got) => {
    if (got === null && held.get(format)?.table === table) held.delete(format);
  });
  return table;
}

import { kinoTitleKey, KINO_SOURCES_MAX, type KinoTitle } from './kino';
import type { VidsrcAvailability } from './vidsrc-embeds';
import { webReaderHeaders } from './web-session';

/**
 * The page's side of /api/web/kino/vidsrc: rows ask one by one as they are drawn, and all the rows drawn
 * together go as one request. Each answer is kept for the visit, so a row that comes back asks nothing.
 * A failed request is forgotten, so the next drawing of the row tries again.
 */

const GATHER_MS = 30;

const known = new Map<string, Promise<VidsrcAvailability | null>>();
let waiting: { key: string; answer: (result: VidsrcAvailability | null) => void }[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;

async function send(batch: readonly { key: string; answer: (result: VidsrcAvailability | null) => void }[]): Promise<void> {
  let results: Record<string, VidsrcAvailability> | null = null;
  try {
    const headers = await webReaderHeaders();
    const titles = batch.map((entry) => entry.key).sort().join(',');
    const response = await fetch(`/api/web/kino/vidsrc?titles=${encodeURIComponent(titles)}`, { credentials: 'omit', headers });
    if (response.ok) results = ((await response.json()) as { vidsrc?: Record<string, VidsrcAvailability> }).vidsrc ?? null;
  } catch {
    results = null;
  }
  for (const entry of batch) {
    const read = results?.[entry.key] ?? null;
    if (read === null) known.delete(entry.key);
    entry.answer(read);
  }
}

function flush(): void {
  timer = null;
  const all = waiting;
  waiting = [];
  for (let at = 0; at < all.length; at += KINO_SOURCES_MAX) void send(all.slice(at, at + KINO_SOURCES_MAX));
}

/** A title's VidSrc availability, or null when it could not be read this time. */
export function askVidsrc(title: KinoTitle): Promise<VidsrcAvailability | null> {
  const key = kinoTitleKey(title);
  const already = known.get(key);
  if (already !== undefined) return already;
  const promise = new Promise<VidsrcAvailability | null>((answer) => {
    waiting.push({ key, answer });
    timer ??= setTimeout(flush, GATHER_MS);
  });
  known.set(key, promise);
  return promise;
}

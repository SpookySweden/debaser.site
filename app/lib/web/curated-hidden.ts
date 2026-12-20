'use client';

import { useEffect, useState } from 'react';

/**
 * The results Luke took out of MEDIA's feed (curation/marks.ts), for the feed itself (use-ranked-feed.ts). This browser's kept list answers at
 * once and is read again behind it for the next visit, so the feed never waits for it twice and nothing on screen moves when it answers. A
 * list that can't be read hides nothing.
 */
const KEPT = 'debaser.media.curated.v1';
const NOTHING: ReadonlySet<string> = new Set();
/** How long a first visit waits for the list before its feed draws without it. */
const WAIT_MS = 3000;

const listFrom = (value: unknown): string[] | null => (Array.isArray(value) && value.every((key) => typeof key === 'string') ? value : null);

function readKept(): ReadonlySet<string> | null {
  try {
    const kept = listFrom(JSON.parse(window.localStorage.getItem(KEPT) ?? 'null'));
    return kept === null ? null : new Set(kept);
  } catch {
    return null;
  }
}

/** Keeps the list in this browser: after a read, and after Luke's own press on the curating page, so his next look at MEDIA already has it. */
export function keepCurated(hidden: readonly string[]): void {
  try {
    window.localStorage.setItem(KEPT, JSON.stringify(hidden));
  } catch {
    /* a browser that keeps nothing asks each visit */
  }
}

async function askCurated(): Promise<ReadonlySet<string> | null> {
  try {
    const response = await fetch('/api/web/curated', { cache: 'no-store', signal: AbortSignal.timeout(WAIT_MS) });
    if (!response.ok) return null;
    const hidden = listFrom(((await response.json()) as { hidden?: unknown }).hidden);
    if (hidden === null) return null;
    keepCurated(hidden);
    return new Set(hidden);
  } catch {
    return null;
  }
}

/** The hidden keys, or null while a browser that has none kept waits for its first answer. `on` false asks for nothing. */
export function useCuratedHidden(on: boolean): ReadonlySet<string> | null {
  const [hidden, setHidden] = useState<ReadonlySet<string> | null>(null);
  useEffect(() => {
    if (!on) return;
    let live = true;
    const kept = readKept();
    // Read after mounting: the server's draw has no kept list, and the first draw must match it.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (kept !== null) setHidden(kept);
    void askCurated().then((asked) => {
      if (live && kept === null) setHidden(asked ?? NOTHING);
    });
    return () => {
      live = false;
    };
  }, [on]);
  return hidden;
}

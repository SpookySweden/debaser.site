/**
 * Starting CARDBOT's log reader. The `new Worker(new URL(...))` line the bundler reads lives in `app/cardbot/CardBotBoot.tsx`
 * and registers here (as the studio's workers do, `app/lib/animate/workers.ts`), so the checks that compile CARDBOT for Node,
 * which has no `import.meta` there, never meet it.
 */
let starter: (() => Worker) | null = null;

export function registerReader(start: () => Worker): void {
  starter = start;
}

/** A new reader, or null where there is no way to make one. */
export function startReaderWorker(): Worker | null {
  if (typeof Worker === 'undefined' || starter === null) return null;
  try {
    return starter();
  } catch {
    return null;
  }
}

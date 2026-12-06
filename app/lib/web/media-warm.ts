'use client';

import { keptSessionAccount, readKept } from '../kept/kept';
import { readHistoryKnown } from '../recommender/history';
import { fetchPictures, keptFirstPictures } from './first-pictures';
import { KEPT_FRESH_MS, SIGNALS_KEPT, keptPool, poolWantsRead, readAndKeepPoolBehind, readAndKeepSignals } from './use-feed-signals';

/**
 * MEDIA made ready before the press (R1130-64 step 3; Luke, 2026-11-30: "Store history locally and have it cached ready for
 * quick results before someone clicks media"). Once a page load, after FORUM's own read has landed and the browser is idle
 * (app/components/MediaWarm.tsx), MEDIA's first-screen reads are made and kept in this browser (app/lib/kept/kept.ts): the
 * whole saved stream, the member's history and their shared signals. MEDIA then opens from them (use-feed-signals.ts,
 * use-history.ts). The pictures of the first screen MEDIA last drew are fetched too (R1130-64 C, first-pictures.ts). A copy kept within the last minutes is not read again. The lives are not read here: they need the taste
 * MEDIA builds, and are kept two minutes by MEDIA itself (use-live-lane.ts).
 */

let warmed = false;

async function keptAge(account: string, name: string): Promise<number> {
  const kept = await readKept<unknown>(account, name, 1);
  const age = kept === null ? Number.POSITIVE_INFINITY : Date.now() - Date.parse(kept.at);
  return Number.isFinite(age) && age >= 0 ? age : Number.POSITIVE_INFINITY;
}

/** Makes and keeps MEDIA's first-screen reads, at most once a page load. Never throws. */
export async function warmMedia(): Promise<void> {
  if (warmed) return;
  warmed = true;
  try {
    const account = keptSessionAccount();
    if (account === null) return;
    const member = account === 'guest' ? null : account;
    // The stream (many pages) and the signals (a few reads) side by side: the quick ones are kept long before the stream.
    const pool = async () => {
      if (poolWantsRead(await keptPool())) await readAndKeepPoolBehind();
    };
    const signals = async () => {
      if ((await keptAge(account, SIGNALS_KEPT)) < KEPT_FRESH_MS) return;
      if (member === null) {
        await readAndKeepSignals(null, []);
        return;
      }
      // The member's history is kept by its own read (history.ts), and names the rooms whose queues the signals read.
      const history = await readHistoryKnown(3000);
      if (history === null || keptSessionAccount() !== account) return;
      await readAndKeepSignals(member, [...new Set(history.filter((row) => row.kind === 'room').map((row) => row.ref))]);
    };
    // The first screen's pictures as MEDIA last drew them (R1130-64 C, first-pictures.ts): a small read, then the browser's own fetches.
    const pictures = async () => {
      fetchPictures(await keptFirstPictures(account));
    };
    await Promise.all([pool(), signals(), pictures()]);
  } catch {
    // A warm-up that fails changes nothing: MEDIA reads as it always did.
  }
}

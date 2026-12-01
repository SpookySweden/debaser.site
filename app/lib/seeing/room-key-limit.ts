/**
 * How often a `+ ROOM` key inside a page may send (SPEC-browser-hooked-in.md, stage 3; the coordinator's review of da572f60). A press
 * in the page counts for some seconds, and the page's own scripts share the key's world, so on the strength of one real press a page
 * could say "pressed" for every find in its tray, again and again. So: one send per find while its first is unanswered, at most one a
 * second, and a few in a while, for every page this tab shows (a page that reloads itself starts nothing new). Over it, nothing is sent.
 */
export const ROOM_KEY_LIMIT = { gapMs: 1000, most: 6, withinMs: 20_000 } as const;

export type RoomKeyVerdict = 'send' | 'sending' | 'too-many';

export function roomKeyLimiter(limit: { gapMs: number; most: number; withinMs: number } = ROOM_KEY_LIMIT) {
  const sent: number[] = [];
  const waiting = new Set<string>();
  return {
    /** Whether a press of the key for `address` may send now; a yes is counted, and holds that find until `answered`. */
    may(address: string, now: number): RoomKeyVerdict {
      if (waiting.has(address)) return 'sending';
      while (sent.length > 0 && now - sent[0] > limit.withinMs) sent.shift();
      if (sent.length >= limit.most) return 'too-many';
      if (sent.length > 0 && now - sent[sent.length - 1] < limit.gapMs) return 'too-many';
      sent.push(now);
      waiting.add(address);
      return 'send';
    },
    answered(address: string): void {
      waiting.delete(address);
    },
  };
}

/** The words on the key when it may not send. */
export const ROOM_KEY_HELD: Record<Exclude<RoomKeyVerdict, 'send'>, string> = {
  sending: 'STILL SENDING THAT ONE.',
  'too-many': 'TOO MANY AT ONCE: WAIT A LITTLE.',
};

export type RoomKeyWords = { words: string; fault: boolean };

/** How long a press waits for its answer before the key is freed and says so (the coordinator's note 1 on stage 4, and its note A). */
export const ROOM_KEY_WAIT_MS = 15_000;
export const ROOM_KEY_SLOW = 'NO ANSWER IN 15 SECONDS: PRESS AGAIN.';
export const ROOM_KEY_BROKE = 'IT DID NOT GO: PRESS AGAIN.';

/** A send's answer, or after `waitMs` the words that it never came; one that fails says so too. Never left waiting, never thrown. */
export function answerWithin(send: () => Promise<RoomKeyWords>, waitMs = ROOM_KEY_WAIT_MS): Promise<RoomKeyWords> {
  return new Promise((done) => {
    const timer = setTimeout(() => done({ words: ROOM_KEY_SLOW, fault: true }), waitMs);
    Promise.resolve()
      .then(send)
      .then(done, () => done({ words: ROOM_KEY_BROKE, fault: true }))
      .finally(() => clearTimeout(timer));
  });
}

/** One count for the whole tab, whichever eye the press came from (the house's copy or OWN EYE's frame). */
const shared = roomKeyLimiter();

/** A key's press, sent if the limit allows (`send` is then called once), else the words for why not. Its find is freed when the answer comes or the wait runs out. */
export async function sendLimited(address: string, send: () => Promise<RoomKeyWords>, limiter = shared, now = Date.now(), waitMs = ROOM_KEY_WAIT_MS): Promise<RoomKeyWords> {
  const verdict = limiter.may(address, now);
  if (verdict !== 'send') return { words: ROOM_KEY_HELD[verdict], fault: true };
  try {
    return await answerWithin(send, waitMs);
  } finally {
    limiter.answered(address);
  }
}

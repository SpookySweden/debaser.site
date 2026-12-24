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

/** How long a press waits for its answer before the key says it is still going (the coordinator's note 1 on stage 4, its note A, and R1201-25). */
export const ROOM_KEY_WAIT_MS = 15_000;
/** How long a find is held for a send that never ends at all (R1201-25): then it is freed, and the key says to look first. */
export const ROOM_KEY_HOLD_MS = 120_000;
export const ROOM_KEY_SLOW = 'NO ANSWER YET: STILL SENDING.';
export const ROOM_KEY_LOST = 'NO ANSWER IN 2 MINUTES: LOOK IN YOUR QUEUE BEFORE PRESSING AGAIN.';
export const ROOM_KEY_BROKE = 'IT DID NOT GO: PRESS AGAIN.';

/**
 * A send's first words: its answer, or after `waitMs` that it is still going (R1201-25: never PRESS AGAIN while it is, or a send that
 * lands late and a second press put the same find in twice). A send still going then tells `late` its real answer when it ends, or
 * after `holdMs` that it never did; `ended` is called once either way, when the find may go again. One that fails says so. Never thrown.
 */
export function answerWithin(send: () => Promise<RoomKeyWords>, waitMs = ROOM_KEY_WAIT_MS, late: (said: RoomKeyWords) => void = () => undefined, holdMs = ROOM_KEY_HOLD_MS, ended: () => void = () => undefined): Promise<RoomKeyWords> {
  return new Promise((first) => {
    let told = false;
    let over = false;
    const end = (said: RoomKeyWords) => {
      if (over) return;
      over = true;
      clearTimeout(slow);
      clearTimeout(lost);
      if (told) late(said);
      else first(said);
      ended();
    };
    const slow = setTimeout(() => {
      told = true;
      first({ words: ROOM_KEY_SLOW, fault: true });
    }, waitMs);
    const lost = setTimeout(() => end({ words: ROOM_KEY_LOST, fault: true }), holdMs);
    // Only a ceiling: in Node (the checks) it never keeps the process open; a browser's timers have no `unref`.
    (lost as unknown as { unref?: () => void }).unref?.();
    Promise.resolve()
      .then(send)
      .then(end, () => end({ words: ROOM_KEY_BROKE, fault: true }));
  });
}

/** One count for the whole tab, whichever eye the press came from (the house's copy or OWN EYE's frame). */
const shared = roomKeyLimiter();

/**
 * A key's press, sent if the limit allows (`send` is then called once), else the words for why not. Its find is held until the send
 * really ends (or the hold runs out), not only the wait: a second press meanwhile says STILL SENDING THAT ONE and sends nothing.
 * A send still going after the wait tells `late` its real answer.
 */
export function sendLimited(address: string, send: () => Promise<RoomKeyWords>, limiter = shared, now = Date.now(), waitMs = ROOM_KEY_WAIT_MS, late: (said: RoomKeyWords) => void = () => undefined, holdMs = ROOM_KEY_HOLD_MS): Promise<RoomKeyWords> {
  const verdict = limiter.may(address, now);
  if (verdict !== 'send') return Promise.resolve({ words: ROOM_KEY_HELD[verdict], fault: true });
  return answerWithin(send, waitMs, late, holdMs, () => limiter.answered(address));
}

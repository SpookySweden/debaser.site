/**
 * Media carried between the two bars (SPEC-player-bars.md, step 4; Luke, 2026-12-17: "dragging the media from one to the other makes
 * them also swap seamlessly, even when putting media from the personal bar onto the room bar"): the whole table of the SPEC as ONE
 * pure function, so what happens for each pair of places and each person's standing is decided in one place and a check can hold every row.
 *
 * Nothing here plays anything. `decideCarry` says what the carry means; the bars' own calls (the room's `playNow` with its second, the
 * personal player's `play`, the room queue's add) do it, and a refusal from the room leaves both bars as they were (`refused`).
 */

/** Where a carried thing comes from: a media card, the personal bar's picture or title, or the room bar's. */
export type CarryFrom = 'card' | 'personal' | 'room';
export type CarryTo = 'personal' | 'room';

/** Who the person is in the room: they may run it (host, a crown holder, or alone in it) or are one of the others. */
export type RoomStanding = 'runs' | 'member';

export type CarryAsk = {
  from: CarryFrom;
  to: CarryTo;
  standing: RoomStanding;
  signedIn: boolean;
  /** The room has something on now. */
  roomOn: boolean;
  /** The personal bar has something on now (a track, a video or a queue). */
  personalOn: boolean;
  /** Other people are in the room. */
  others: boolean;
  /** The destination can play it (a sound or a video the room's players take; the personal bar's players). */
  playable: boolean;
  /** The other bar is up (docked or floating); false: its space opens for a carried card. */
  otherBarUp: boolean;
};

export type CarryAction =
  /** A media card dropped on a bar: step 1's prompt, QUEUE or PLAY NOW. */
  | 'prompt'
  /** The two trade places at once, each at its own second. */
  | 'swap'
  /** Goes to the back of the room's queue; the sender's own carries on. */
  | 'queue-back'
  /** It moves over; the personal bar goes on with its own queue. */
  | 'move'
  /** A copy comes over from the same second; the room plays on. */
  | 'copy'
  /** Nothing moves; the bar says why and offers OPEN. */
  | 'cannot'
  /** Signed out: the room bar says LOG IN TO ADD. */
  | 'login'
  /** Dropped on the bar it came from. */
  | 'nothing';

export type CarryDecision = {
  action: CarryAction;
  /** The bar says UNDO for this long after (milliseconds), or 0. */
  undoMs: number;
  /** What the destination bar says, in the bar's own words. */
  says: string;
  /** Whether the other bar's missing space opens while a card is carried to it (only a card, only one bar up). */
  opensSpace: boolean;
};

/** The room bar's UNDO stays this long after a swap (the SPEC: "UNDO for 8 seconds"). */
export const UNDO_MS = 8000;

export const SAYS = {
  swapped: 'SWAPPED WITH THE ROOM',
  swappedBack: 'SWAPPED WITH YOUR PERSONAL BAR',
  queued: "ADDED TO THE ROOM'S QUEUE",
  moved: 'MOVED TO THE ROOM',
  copied: 'COPIED TO YOUR PERSONAL BAR: THE ROOM PLAYS ON',
  login: 'LOG IN TO ADD',
  cannot: 'THAT CANNOT PLAY HERE. OPEN IT AT ITS SOURCE, OR USE ITS OWN PLAY KEY.',
  liveRoom: 'THE ROOM IS LIVE: ITS SONG STAYS IN THE ROOM. USE ITS QUEUE.',
  noRead: 'THE ROOM COULD NOT BE READ: TRY AGAIN IN A MOMENT.',
  halfDone: 'THE ROOM TOOK IT, BUT YOUR PERSONAL BAR DID NOT CHANGE: USE ITS OWN KEYS.',
  refused: 'THE ROOM DID NOT TAKE IT: BOTH BARS ARE AS THEY WERE',
  nothing: '',
} as const;

/**
 * What a carry means. The rows, in the SPEC's order:
 *  - a media card, only one bar up: the missing bar's space opens beside it; dropped on any bar, the step 1 prompt;
 *  - personal to room: signed out says LOG IN TO ADD; what the room cannot play stays; nothing on in the room: it moves over;
 *    alone, host or crown: they trade (UNDO 8 s); anyone else: the back of the room's queue;
 *  - room to personal: what the personal bar cannot play stays; alone, host or crown: they trade (nothing on the personal bar
 *    and others present: a copy, the room plays on: the default, not Luke's words); anyone else: a copy from the same second.
 */
export function decideCarry(ask: CarryAsk): CarryDecision {
  const none = (action: CarryAction, says: string): CarryDecision => ({ action, undoMs: 0, says, opensSpace: false });
  if (ask.from === 'card') {
    return { action: 'prompt', undoMs: 0, says: '', opensSpace: !ask.otherBarUp };
  }
  if (ask.from === ask.to) return none('nothing', SAYS.nothing);
  if (ask.from === 'personal') {
    if (!ask.signedIn) return none('login', SAYS.login);
    if (!ask.playable) return none('cannot', SAYS.cannot);
    if (!ask.roomOn) return none('move', SAYS.moved);
    if (ask.standing === 'runs') return { action: 'swap', undoMs: UNDO_MS, says: SAYS.swapped, opensSpace: false };
    return none('queue-back', SAYS.queued);
  }
  // From the room to the personal bar.
  if (!ask.playable) return none('cannot', SAYS.cannot);
  if (ask.standing === 'runs') {
    if (!ask.personalOn && ask.others) return none('copy', SAYS.copied);
    return { action: 'swap', undoMs: UNDO_MS, says: SAYS.swappedBack, opensSpace: false };
  }
  return none('copy', SAYS.copied);
}

/** A swap that the room refused or that lost its connection: both bars stay as they were, and it says so. Never half a swap. */
export function refusedDecision(): CarryDecision {
  return { action: 'cannot', undoMs: 0, says: SAYS.refused, opensSpace: false };
}

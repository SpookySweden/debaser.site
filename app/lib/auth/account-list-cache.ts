/**
 * One read of the account list for everything on a page that wants it (R1130-53, point 1).
 *
 * A cold board page asked `account_list` five times for a member: the comms picker (again on every sign-in event), the
 * play history's names, and others, each its own request for the same answer. Now the answer is shared: callers in the
 * same moment share one request, and an answer is kept for KEEP_MS so a caller a few seconds later asks nothing.
 *
 * It is never handed to anybody it was not read for: it belongs to one signed-in account (or to nobody signed in), so
 * signing in or out reads again. And it is dropped at once when it may have gone stale: the member's own save of their
 * name or picture (so a rename never shows the old name for half a minute), a ban or a lifted ban.
 */

/** How long one answer is handed out again. */
export const ACCOUNT_LIST_KEEP_MS = 30_000;

type Held = { who: string | null; at: number; answer: Promise<unknown> };
let held: Held | null = null;

/**
 * The account list for `who` (the signed-in account's id, or null): the held answer when it is theirs and fresh,
 * otherwise `read()`, shared with anybody asking while it runs. A refused read is not kept. Each caller gets its own copy
 * of the list and of each account in it, so one caller sorting the list or changing an account changes nobody else's.
 */
export function sharedAccountList<T extends object>(who: string | null, read: () => Promise<T[]>, now: number = Date.now()): Promise<T[]> {
  if (held === null || held.who !== who || now - held.at >= ACCOUNT_LIST_KEEP_MS) {
    const mine: Held = { who, at: now, answer: Promise.resolve().then(read) };
    held = mine;
    mine.answer.catch(() => {
      if (held === mine) held = null;
    });
  }

  return (held.answer as Promise<T[]>).then((list) => list.map((account) => ({ ...account })));
}

/** Drops the held answer: the next caller reads again. */
export function forgetAccountList(): void {
  held = null;
}

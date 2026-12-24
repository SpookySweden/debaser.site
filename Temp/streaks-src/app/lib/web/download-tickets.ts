import { randomBytes, timingSafeEqual } from 'node:crypto';

/**
 * The step between the press and the browser's own download (SPEC-downloads-playlists.md part 2, push 2). Server-only,
 * in this server's memory. A link the browser follows can't carry the sign-in (it lives in the page, not in a cookie), so
 * the press (a POST with the session) opens the file and is answered a ticket, and the same answer leaves a claim in a
 * cookie that only the download address is sent; the browser then follows `GET /api/web/download?ticket=…`, which hands the
 * file over only with both, so the ticket works once, for the account and the browser that pressed. The file streams to
 * it as an attachment, so the browser's own download bar shows how far it has got.
 *
 * The coordinator's conditions (2026-12-02): a ticket is long and random, used once, tied to the account that pressed, and
 * dies at two minutes, when its file is closed; at most two downloads at a time per account and six for the whole server
 * (SERVER's home upload is shared), each counted from the press until its transfer ends or is stopped.
 */
export type Ticketed<T> = { userId: string; name: string; value: T; claim: string; expires: number; timer: ReturnType<typeof setTimeout> };

export const TICKET_MS = 120_000;
export const MAX_PER_ACCOUNT = 2;
export const MAX_ON_SERVER = 6;
export const ACCOUNT_BUSY = 'TOO MANY DOWNLOADS RIGHT NOW: TWO AT A TIME. WAIT FOR ONE TO FINISH.';
export const SERVER_BUSY = 'TOO MANY DOWNLOADS RIGHT NOW: THE SERVER IS BUSY. TRY AGAIN IN A FEW MINUTES.';

const TOKEN = /^[A-Za-z0-9_-]{32}$/;

function sameText(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

/** `lifeMs`: two minutes on the site; a check may make it short. */
export function makeTicketDesk<T>(close: (value: T) => void, now: () => number = Date.now, lifeMs: number = TICKET_MS) {
  const tickets = new Map<string, Ticketed<T>>();
  const running = new Map<string, number>();
  let total = 0;

  function release(userId: string) {
    const left = (running.get(userId) ?? 0) - 1;
    if (left < 0) return;
    if (left === 0) running.delete(userId);
    else running.set(userId, left);
    total -= 1;
  }
  const drop = (token: string) => {
    const held = tickets.get(token);
    if (!held) return;
    tickets.delete(token);
    clearTimeout(held.timer);
    release(held.userId);
    close(held.value);
  };
  const prune = () => {
    const at = now();
    for (const [token, held] of tickets) if (held.expires <= at) drop(token);
  };

  return {
    /**
     * Holds a place for this account from the press, before anything is fetched, so presses at once can't pass the count
     * together. The refusal's words, or null with the place held: `issue` keeps it, `release` gives it back.
     */
    reserve(userId: string): string | null {
      prune();
      if ((running.get(userId) ?? 0) >= MAX_PER_ACCOUNT) return ACCOUNT_BUSY;
      if (total >= MAX_ON_SERVER) return SERVER_BUSY;
      running.set(userId, (running.get(userId) ?? 0) + 1);
      total += 1;
      return null;
    },
    /** Gives back a place `reserve` held, when the press ends without a ticket. */
    release,
    /** Holds an opened file in the account's reserved place: the ticket to fetch it with and the claim the browser keeps. */
    issue(userId: string, name: string, value: T): { ticket: string; claim: string } {
      const ticket = randomBytes(24).toString('base64url');
      const claim = randomBytes(24).toString('base64url');
      // Dropped at two minutes even if nobody asks the desk anything again.
      const timer = setTimeout(() => drop(ticket), lifeMs + 50);
      if (typeof timer === 'object' && 'unref' in timer) timer.unref();
      tickets.set(ticket, { userId, name, value, claim, expires: now() + lifeMs, timer });
      return { ticket, claim };
    },
    /**
     * The held file, once, and only with its claim: the wrong claim leaves the ticket for the right browser. `finish` is
     * called when its transfer ends.
     */
    redeem(token: string, claim: string): (Pick<Ticketed<T>, 'userId' | 'name' | 'value'> & { finish: () => void }) | null {
      prune();
      if (!TOKEN.test(token) || !TOKEN.test(claim)) return null;
      const held = tickets.get(token);
      if (!held || !sameText(held.claim, claim)) return null;
      tickets.delete(token);
      clearTimeout(held.timer);
      let done = false;
      return {
        userId: held.userId,
        name: held.name,
        value: held.value,
        finish: () => {
          if (done) return;
          done = true;
          release(held.userId);
        },
      };
    },
    /** For the check: how many are held and running. */
    counts() {
      return { held: tickets.size, running: total };
    },
  };
}

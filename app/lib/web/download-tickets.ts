import { randomBytes } from 'node:crypto';

/**
 * The step between the press and the browser's own download (SPEC-downloads-playlists.md part 2, push 2). Server-only,
 * in this server's memory. A link the browser follows can't carry the sign-in, so the press (a POST with the session)
 * opens the file and is answered a ticket; the browser then follows `GET /api/web/download?ticket=…` and the file streams to
 * it as an attachment, so the browser's own download bar shows how far it has got.
 *
 * A ticket is long and random, used once, tied to the account that pressed, and lasts a minute; one not fetched by
 * then is dropped and its file closed. One account has at most three downloads at a time (the SPEC's default for songs
 * and short videos), counted from the press until the transfer ends or is stopped.
 */
export type Ticketed<T> = { userId: string; name: string; value: T; expires: number };

export const TICKET_MS = 60_000;
export const MAX_AT_ONCE = 3;
export const BUSY_REFUSAL = 'BUSY: THREE DOWNLOADS AT A TIME. WAIT FOR ONE TO FINISH.';

export function makeTicketDesk<T>(close: (value: T) => void, now: () => number = Date.now) {
  const tickets = new Map<string, Ticketed<T>>();
  const running = new Map<string, number>();

  const drop = (token: string) => {
    const held = tickets.get(token);
    if (!held) return;
    tickets.delete(token);
    finish(held.userId);
    close(held.value);
  };
  const prune = () => {
    const at = now();
    for (const [token, held] of tickets) if (held.expires <= at) drop(token);
  };
  function finish(userId: string) {
    const left = (running.get(userId) ?? 1) - 1;
    if (left <= 0) running.delete(userId);
    else running.set(userId, left);
  }

  return {
    /** Whether this account may start another. */
    hasRoom(userId: string): boolean {
      prune();
      return (running.get(userId) ?? 0) < MAX_AT_ONCE;
    },
    /** Holds an opened file for its account; the ticket to fetch it with. */
    issue(userId: string, name: string, value: T): string {
      prune();
      const token = randomBytes(24).toString('base64url');
      tickets.set(token, { userId, name, value, expires: now() + TICKET_MS });
      running.set(userId, (running.get(userId) ?? 0) + 1);
      return token;
    },
    /** The held file, once: gone from the desk whether or not it is the right account. `finish` is called when its transfer ends. */
    redeem(token: string): (Ticketed<T> & { finish: () => void }) | null {
      prune();
      if (!/^[A-Za-z0-9_-]{32}$/.test(token)) return null;
      const held = tickets.get(token);
      if (!held) return null;
      tickets.delete(token);
      let done = false;
      return { ...held, finish: () => (done ? undefined : ((done = true), finish(held.userId))) };
    },
    /** For the check: how many are held and running. */
    counts() {
      return { held: tickets.size, running: [...running.values()].reduce((a, b) => a + b, 0) };
    },
  };
}

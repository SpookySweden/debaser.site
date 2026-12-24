import { againAfter } from './rejoin';
import { NOT_ALLOWED } from './rules';

/**
 * A room write that never arrived is tried again (R1201-29): the host's "nothing on" at a video's end was lost while the database was
 * away, so the room kept naming the finished video, never went black, and AUTOPLAY never came, even once the database was back.
 *
 * Tries `write` again 2 s, 4 s ... at most 30 s apart, while `stillWanted()` says so. NOT ALLOWED (row-level security: the room
 * ended, or its host or crowns changed) is not tried again. Every other refusal is: with the database away, its gateway answers
 * with a code too, which `refused` reads as a refusal for good. Resolves true once a write lands, false when it stops.
 */
export function writeAgain(write: () => Promise<unknown>, stillWanted: () => boolean): Promise<boolean> {
  return new Promise((done) => {
    // The first try waits 2 s; the next ones 4 s, 8 s ...
    let tries = 1;
    const attempt = () => {
      if (!stillWanted()) return done(false);
      write().then(
        () => done(true),
        (failure: unknown) => {
          if (failure instanceof Error && failure.message === NOT_ALLOWED) return done(false);
          const wait = againAfter(tries);
          tries += 1;
          setTimeout(attempt, wait);
        },
      );
    };
    setTimeout(attempt, againAfter(0));
  });
}

/** The faults a write that lands puts right: the room's own line again, not something the reader was told about a press. */
export const WRITE_FAULTS: readonly string[] = ['THE STREAM COULD NOT BE UPDATED.', 'THE NEXT FILE COULD NOT START.'];

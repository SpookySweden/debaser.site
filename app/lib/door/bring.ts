import type { PublicProfile } from '../profile/types';

/** What the walk puts on a new account, each by itself: what does not come along is said, and tried again. */
export type Part = 'name' | 'picture' | 'song';

const listed = (parts: readonly Part[]) => parts.map((part, index) => `${index === 0 ? '' : index === parts.length - 1 ? ' and ' : ', '}your ${part}`).join('');
/** Said when some of it did not come along. */
export const leftWords = (parts: readonly Part[]) => `Not on your page yet: ${listed(parts)}. What you chose is kept here.`;
/** Said when the page itself does not answer, so that nobody knows yet whether it is a new one. */
export const UNREAD_WORDS = 'Your page does not answer, so what you chose is not on it yet. It is kept here.';
/** Said afterwards, when this tab could not hold a picture of one's own while they were away for the key. */
export const DROPPED_WORDS = 'Your picture was too large to come along. Pick it again on your page.';

const TRIES_MS = [0, 1000, 2000, 4000];
const ANSWER_MS = 10000;
/**
 * Somebody's page, asked for a few times: null when it does not answer. An answer that there is none yet is asked once more, and then
 * it is a new account's (`none`): its first change makes the page.
 */
export async function pageOf(ask: () => Promise<PublicProfile | null>, none: () => PublicProfile, tries: readonly number[] = TRIES_MS, limit = ANSWER_MS): Promise<PublicProfile | null> {
  let empty = 0;
  for (const wait of tries) {
    if (wait > 0) await new Promise((done) => setTimeout(done, wait));
    let timer: ReturnType<typeof setTimeout> | undefined;
    const late = new Promise<undefined>((done) => {
      timer = setTimeout(() => done(undefined), limit);
    });
    const found = await Promise.race([ask().catch(() => undefined), late]);
    clearTimeout(timer);
    if (found) return found;
    if (found === null && (empty += 1) === 2) return none();
  }
  return null;
}

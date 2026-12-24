import { threadsWithNewMessages } from '../comms/threads';
import type { CommsThread } from '../comms/types';

/**
 * What the phone's comms line (step 8c, `PhoneCommsBanner.tsx`) makes of a new snapshot of the store: which messages
 * it has now seen, and the conversation to show a line for, if any. The rule for news is the desktop's
 * (`threadsWithNewMessages`, as in `CommsNotifier`): a message by somebody else that was not seen before. Before the
 * seed (`known` null) nothing is news; on COMMS itself nothing is shown, though everything still counts as seen.
 */
export function commsNews(
  snapshot: CommsThread[],
  userId: string,
  known: ReadonlySet<string> | null,
  onComms: boolean,
): { known: Set<string>; show: string | null } {
  const mine = snapshot.filter((thread) => thread.participants.includes(userId));
  const arrivals = known === null ? [] : threadsWithNewMessages(mine, userId, new Set(known));
  const seen = new Set([...(known ?? []), ...mine.flatMap((thread) => thread.messages.map((message) => message.id))]);
  const newest = arrivals[0];
  return { known: seen, show: newest === undefined || onComms ? null : newest.id };
}

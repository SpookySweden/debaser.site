import { storedVisitorRoomId } from '../watch/own-room-client';

/** What somebody without an account already has in this browser, in plain words: it is theirs still when they come in. (Every browser
 * holds a room of its own, used or not: it is said only to somebody who has been in the rooms.) */
export function comesAlong(guest: boolean): string[] {
  const has = (key: string) => {
    try {
      return !['', '{}', '[]'].includes(window.localStorage.getItem(key) ?? '');
    } catch {
      return false;
    }
  };
  return [...(guest ? ['your name in the rooms', ...(storedVisitorRoomId() !== null ? ['your own room'] : [])] : []), ...(has('debaser.forum.drafts.v1') ? ['the words you began to write'] : [])];
}

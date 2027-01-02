/**
 * GAMES, the side panel's key and a game as the site's background: on for a browser tab that asked with `?games=1`, until the tab is
 * closed or `?games=off`. Nobody else sees any of it. (`FOR_ALL` is the one word that puts it on for everybody.)
 */
const FOR_ALL = false;
const KEY = 'debaser.games.try.v1';

let on: boolean | null = null;

function read(): boolean {
  if (FOR_ALL) return true;
  let kept = false;
  try {
    kept = window.sessionStorage.getItem(KEY) === '1';
  } catch {
    // No storage: the address alone says it.
  }
  const asked = new URLSearchParams(window.location.search).get('games');
  const next = asked === null ? kept : asked !== 'off';
  try {
    if (next) window.sessionStorage.setItem(KEY, '1');
    else window.sessionStorage.removeItem(KEY);
  } catch {
    // As above.
  }
  return next;
}

/** Asked once a page: the address may lose the word as one goes on, and it stays on. */
export function gamesOn(): boolean {
  on ??= typeof window === 'undefined' ? FOR_ALL : read();
  return on;
}

export const gamesOnServer = (): boolean => FOR_ALL;

/** It never changes while a page is open. */
export const subscribeToGamesOn = () => () => undefined;

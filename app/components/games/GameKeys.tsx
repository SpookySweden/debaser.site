'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { askToCloseGame, gameNow, gameOnServer, gameRunning, resumeGame, showSite, siteLifted, subscribeToGame } from '../../lib/games/background-game';
import { PLATE, PLATE_PRESSED } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';
import { escapeLeaves, subscribeToEscape, toggleGameScreen } from '../../lib/games/game-keys';
import { screenIsFull, screenIsTheBrowsers, siteCanFullscreen, subscribeToScreen } from '../../lib/ui/whole-site-fullscreen';
import KeyWords from './KeyWords';

const never = () => () => undefined;

/**
 * How far down the browser's own line reaches ("To exit full screen, press and hold Esc", Chrome and Edge: 46 to 98 pixels from the top, in
 * the middle), which it shows for some seconds as the screen goes full, over everything. A game's settings stand under it, or RESUME and
 * CLOSE GAME would lie beneath it just when they are first looked for (`headroom`, ../DockWindow.tsx).
 */
const BROWSERS_LINE = 108;
export function useRoomForTheBrowsersLine(): number | undefined {
  const running = useSyncExternalStore(subscribeToGame, gameRunning, () => false);
  const full = useSyncExternalStore(subscribeToScreen, screenIsFull, () => false);
  return running && full ? BROWSERS_LINE : undefined;
}

/**
 * The head of a running game's settings: back into it, the site, the full screen, and out of it, each by the mouse alone, and the line
 * of keys that do the same. In CYCLICAL OMEGA's it stands over the background's own sheet (`../BackdropSettingsWindow.tsx`), in a
 * framed game's over what the game offers (`./GameSettingsWindow.tsx`).
 */
export default function GameKeys() {
  const game = useSyncExternalStore(subscribeToGame, gameNow, gameOnServer);
  const full = useSyncExternalStore(subscribeToScreen, screenIsFull, () => false);
  const browsers = useSyncExternalStore(subscribeToScreen, screenIsTheBrowsers, () => false);
  const can = useSyncExternalStore(never, siteCanFullscreen, () => true);
  const leaves = useSyncExternalStore(subscribeToEscape, escapeLeaves, () => false);
  // Opened from inside the game, the keyboard stands on RESUME: ENTER goes straight back. (Over the site it stays where it was.)
  const resume = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (siteLifted()) resume.current?.focus({ preventScroll: true });
  }, []);
  if (game.id === null) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pb-2 text-key text-ink" role="group" aria-label="THE GAME" data-game-keys="">
      <button ref={resume} type="button" className={PLATE} onClick={resumeGame} data-game-key="resume" {...explain('Shuts the settings and goes back into the game.', 'The site is out of the way; TAB brings it back.')}>
        [ RESUME ]
      </button>
      <button type="button" className={game.away ? PLATE : PLATE_PRESSED} aria-pressed={!game.away} onClick={game.away ? showSite : resumeGame} data-game-key="site" {...explain(game.away ? 'Brings the rest of the site back over the game, as you left it.' : 'Puts the rest of the site out of the way again, as it is.', 'TAB does the same.')}>
        {game.away ? '[ SHOW THE SITE ]' : '[ THE SITE ]'}
      </button>
      {can ? (
        <button type="button" className={full ? PLATE_PRESSED : PLATE} aria-pressed={full} disabled={browsers} title={browsers ? 'F11 LEAVES IT' : undefined} onClick={toggleGameScreen} data-game-key="screen" data-site-fullscreen-key={full ? 'leave' : 'enter'} {...explain(full ? 'Leaves full screen; the game stays.' : 'Goes full screen again.', 'F11 does the same.')}>
          [ FULL SCREEN ]
        </button>
      ) : null}
      <button type="button" className={PLATE} onClick={askToCloseGame} data-game-key="close" {...explain('Ends the game: the background and the site are as they were before it.', game.online ? 'Somebody far away is playing with you: it asks once more.' : undefined)}>
        {game.asks ? '[ LEAVE THE MATCH? ]' : '[ CLOSE GAME ]'}
      </button>
      <span className="text-label" data-game-line-kept="">
        <KeyWords />
      </span>
      {/* Which of the two this browser is: one that gives ESC to the game, or one that leaves the full screen by it as well. */}
      {can ? (
        <span className="text-label" data-game-escape={leaves ? 'leaves' : 'ours'}>
          {leaves ? 'IN THIS BROWSER ESC LEAVES FULL SCREEN TOO.' : 'HOLDING ESC LEAVES FULL SCREEN.'}
        </span>
      ) : null}
    </div>
  );
}

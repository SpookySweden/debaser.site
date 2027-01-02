'use client';

import { useSyncExternalStore, type ReactNode } from 'react';
import { askToCloseGame, gameNow, gameOnServer, openGameSettings, playTitle, resumeGame, subscribeToGame } from '../../lib/games/background-game';
import { explain } from '../../lib/ui/explain';

/**
 * The running game in the dock (`../dock/Dock.tsx`), first in the row while there is one: its name goes back into it from the site, and
 * from inside it opens its settings; the key beside it closes it. So the mouse alone finds every way in and out.
 */
export default function GameTile({ mark }: { mark: ReactNode }) {
  const game = useSyncExternalStore(subscribeToGame, gameNow, gameOnServer);
  if (game.id === null) return null;
  const title = playTitle(game.id);
  const name = game.away ? `${title}: ITS SETTINGS` : `${title}: BACK INTO THE GAME`;
  return (
    <span className="dock-slot" data-dock-slot="game">
      <span className="dock-game">
      <button
        type="button"
        onClick={game.away ? openGameSettings : resumeGame}
        aria-label={name}
        title={name}
        className="dock-tile frame"
        data-dock-game={game.id}
        {...explain(game.away ? 'Opens the settings of the game you are in.' : 'Goes back into the game: the site is out of the way again.', 'This tile stands here while a game runs.')}
      >
        <span aria-hidden="true" className="dock-mark">
          {mark}
        </span>
        <span aria-hidden="true" className="dock-word">
          {title}
        </span>
      </button>
      <button type="button" onClick={askToCloseGame} aria-label={`CLOSE ${title}`} title={`CLOSE ${title}`} className="dock-game-close key text-label" data-dock-game-close="" {...explain(`Closes ${title}: the background and the site are as they were before it.`)}>
        [ CLOSE ]
      </button>
      </span>
      <span aria-hidden="true" className="dock-lit" data-on="true" />
    </span>
  );
}

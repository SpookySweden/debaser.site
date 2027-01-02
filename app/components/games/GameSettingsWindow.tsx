'use client';

import { useSyncExternalStore } from 'react';
import { closeGameSettings, gameNow, gameOnServer, playTitle, subscribeToGame } from '../../lib/games/background-game';
import { pressFrameSetting } from '../../lib/games/frame-words';
import { PLATE, PLATE_PRESSED, TITLE_BAR_INACTIVE } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';
import DockWindow from '../DockWindow';
import GameKeys from './GameKeys';

/** A framed game's settings: the ways in and out (`./GameKeys.tsx`), and under them whatever the game itself offers, as it names it. */
export default function GameSettingsWindow() {
  const game = useSyncExternalStore(subscribeToGame, gameNow, gameOnServer);
  if (game.id === null) return null;
  return (
    <DockWindow id="game" layoutId={`game-${game.id}`} title={playTitle(game.id)} onClose={closeGameSettings} dock="top" defaultSize={{ w: 560, h: 320 }} minSize={{ w: 320, h: 200 }}>
      <GameKeys />
      <div className={TITLE_BAR_INACTIVE}>
        <span>SETTINGS</span>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-2 text-key text-ink" data-game-offers={game.offers.length}>
        {game.offers.length === 0 ? <span>{game.ready ? 'NONE.' : 'READING...'}</span> : null}
        {game.offers.map((offer) => (
          <button
            key={offer.id}
            type="button"
            className={offer.kind === 'switch' && offer.on ? PLATE_PRESSED : PLATE}
            aria-pressed={offer.kind === 'switch' ? offer.on : undefined}
            onClick={() => pressFrameSetting(offer.id)}
            data-game-offer={offer.id}
            {...explain(offer.kind === 'switch' ? `Turns ${offer.label} on or off in the game.` : `Does ${offer.label} in the game, there and then.`, 'One of the game\'s own settings.')}
          >
            [ {offer.label} ]
          </button>
        ))}
      </div>
    </DockWindow>
  );
}

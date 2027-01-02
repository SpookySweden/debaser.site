'use client';

import { useSyncExternalStore } from 'react';
import { closeGameSettings, gameNow, gameOnServer, playTitle, resumeGame, subscribeToGame, type FrameSetting } from '../../lib/games/background-game';
import { setFrameSetting } from '../../lib/games/frame-words';
import { FIELD_TIGHT, PLATE, PLATE_PRESSED, TITLE_BAR_INACTIVE } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';
import DockWindow from '../DockWindow';
import GameKeys, { useRoomForTheBrowsersLine } from './GameKeys';

/** A framed game's settings: the ways in and out (`./GameKeys.tsx`), and under them whatever the game itself offers, as it names it. */
export default function GameSettingsWindow() {
  const game = useSyncExternalStore(subscribeToGame, gameNow, gameOnServer);
  const headroom = useRoomForTheBrowsersLine();
  if (game.id === null) return null;
  return (
    <DockWindow id="game" layoutId={`game-${game.id}`} title={playTitle(game.id)} onClose={closeGameSettings} dock="top" defaultSize={{ w: 640, h: 480 }} minSize={{ w: 320, h: 200 }} headroom={headroom} ofGame>
      <GameKeys />
      <div className={TITLE_BAR_INACTIVE}>
        <span>SETTINGS</span>
      </div>
      <div className="flex flex-col gap-2 pt-2 text-key text-ink" data-game-offers={game.offers.length}>
        {game.offers.length === 0 ? <span>{game.ready ? 'NONE.' : 'READING...'}</span> : null}
        {game.offers.filter((offer) => offer.kind !== 'press').map((offer) => <Row key={offer.id} offer={offer} />)}
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {game.offers.map((offer) =>
            offer.kind === 'press' ? (
              <button key={offer.id} type="button" className={PLATE} disabled={offer.locked} onClick={() => press(offer.id)} data-game-offer={offer.id} {...explain(`${offer.label}: does it in the game and goes back into it.`, 'Not while somebody far away plays with you.')}>
                [ {offer.label} ]
              </button>
            ) : null,
          )}
        </p>
      </div>
    </DockWindow>
  );
}

/** Done there and then, and seen there: a new map begins, or the link for a friend stands in the game's own picture. */
function press(id: string) {
  setFrameSetting(id);
  resumeGame();
}

/** One setting with a value: its name, and what sets it. */
function Row({ offer }: { offer: FrameSetting }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1" data-game-offer={offer.id}>
      <span className="w-44 shrink-0">
        {offer.label}
        {offer.restarts ? <span className="block text-label">STARTS THE GAME ANEW</span> : null}
      </span>
      {offer.kind === 'switch' ? (
        <button type="button" className={offer.on ? PLATE_PRESSED : PLATE} aria-pressed={offer.on} aria-label={offer.label} disabled={offer.locked} onClick={() => setFrameSetting(offer.id)} {...explain(`Turns ${offer.label} on or off in the game.`)}>
          {offer.on ? '[ ON ]' : '[ OFF ]'}
        </button>
      ) : null}
      {offer.kind === 'range' ? (
        <input type="range" className="h-5 min-w-0 flex-1 cursor-pointer accent-bubble" min={offer.from} max={offer.to} step={offer.step} value={offer.value} disabled={offer.locked} aria-label={offer.label} onChange={(event) => setFrameSetting(offer.id, Number(event.target.value))} />
      ) : null}
      {offer.kind === 'choice'
        ? offer.options.map(([value, label]) => (
            <button key={value} type="button" className={value === offer.value ? PLATE_PRESSED : PLATE} aria-pressed={value === offer.value} disabled={offer.locked} onClick={() => setFrameSetting(offer.id, value)} {...explain(`Sets ${offer.label} to ${label} in the game.`, offer.restarts ? 'The game begins anew with it.' : undefined)}>
              [ {label} ]
            </button>
          ))
        : null}
      {/* (Handed over as one leaves the box: the game tells its settings back at each word, and the box is the reader's while they write.) */}
      {offer.kind === 'text' ? (
        <input
          key={offer.value}
          type="text"
          className={`${FIELD_TIGHT} min-w-0 flex-1`}
          defaultValue={offer.value}
          maxLength={offer.most}
          disabled={offer.locked}
          aria-label={offer.label}
          onBlur={(event) => (event.target.value === offer.value ? undefined : setFrameSetting(offer.id, event.target.value))}
          onKeyDown={(event) => (event.key === 'Enter' ? event.currentTarget.blur() : undefined)}
        />
      ) : null}
    </div>
  );
}

'use client';

import { useSyncExternalStore } from 'react';
import { askToCloseGame, gameNow, gameOnServer, playGame, PLAYS, subscribeToGame } from '../../lib/games/background-game';
import { PANEL, PLATE, PLATE_PRESSED } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';
import KeyWords from './KeyWords';

/** The games that become the site's background, at the head of the GAMES window (whose title names them), and the keys that lead out of them. */
export default function PlayList() {
  const game = useSyncExternalStore(subscribeToGame, gameNow, gameOnServer);
  return (
    <section className={PANEL} aria-label="GAMES" data-play-list="">
      <div className="grid gap-3 p-2 text-ink">
        {PLAYS.map((play) => {
          const on = game.id === play.id;
          return (
            <div key={play.id} className="flex flex-wrap items-center gap-x-3 gap-y-1" data-play={play.id}>
              <div className="min-w-0 flex-1">
                <p className="text-key font-strong">{play.title}</p>
                <p className="text-label">{play.line}</p>
                {play.credit === undefined ? null : <p className="text-label">{play.credit}</p>}
              </div>
              <button type="button" className={on ? PLATE_PRESSED : PLATE} onClick={() => playGame(play.id)} data-play-key={play.id} {...explain(on ? 'Goes back into the game: the site is out of the way again.' : play.what, 'Your own background comes back when you close the game.')}>
                {on ? '[ BACK TO IT ]' : '[ PLAY ]'}
              </button>
              {on ? (
                <button type="button" className={PLATE} onClick={askToCloseGame} data-play-close={play.id} {...explain('Ends the game: the background and the site are as they were before it.')}>
                  [ CLOSE GAME ]
                </button>
              ) : null}
            </div>
          );
        })}
        <p className="text-label" data-game-line-kept="">
          IN A GAME: <KeyWords />
        </p>
      </div>
    </section>
  );
}

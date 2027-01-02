'use client';

import { useEffect, useRef } from 'react';
import { closeGame, frameSays, gameNow, onGoodbye, openGameSettings, playTitle } from '../../lib/games/background-game';
import { gameKey, setFramed } from '../../lib/games/game-keys';
import { onFrameSetting, readSettings } from '../../lib/games/frame-words';

/** How long a framed game may take to draw its first picture. */
const READY_MS = 20_000;

/** What the game's own page says (`public/rounds/`): only from our own address, and only from this frame. */
type Said = { rounds?: string; why?: unknown; online?: unknown; key?: unknown; settings?: unknown };

/**
 * ROUNDS behind the site: its own page (`/arcade/rounds`) in a frame over the background, which stands still meanwhile. The two speak by
 * messages. Here: `cover` while the site or the settings lie over it, `play` when they are gone, `set` for one of its settings, `bye`
 * before it goes. There: `ready`, `cannot`, `state`, `settings`, and the keys that are the site's (`key`).
 */
export default function GameFrame({ covered, leaving }: { covered: boolean; /** Its game is closed: it stands a moment longer, unseen. */ leaving: boolean }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const coveredNow = useRef(covered);
  const ready = useRef(false);

  useEffect(() => {
    const own = frame.current;
    if (own === null) return;
    const tell = (word: Record<string, unknown>) => own.contentWindow?.postMessage(word, window.location.origin);
    const began = () => tell({ game: coveredNow.current ? 'cover' : 'play' });
    const late = window.setTimeout(() => {
      if (!ready.current) closeGame(`${playTitle('rounds')} DID NOT START: NO ANSWER.`);
    }, READY_MS);
    const heard = (event: MessageEvent<Said>) => {
      if (event.origin !== window.location.origin || event.source !== own.contentWindow || typeof event.data !== 'object' || event.data === null) return;
      const said = event.data;
      // (Its game is closed, or another has begun: what it still says is nobody's.)
      if (gameNow().id !== 'rounds') return;
      if (said.rounds === 'ready') {
        ready.current = true;
        frameSays({ ready: true });
        setFramed(own.contentWindow);
        began();
      }
      if (said.rounds === 'cannot') closeGame(`${playTitle('rounds')} DID NOT START${typeof said.why === 'string' && said.why !== '' ? `: ${said.why.slice(0, 120).toUpperCase()}` : '.'}`);
      if (said.rounds === 'state') frameSays({ online: said.online === true });
      if (said.rounds === 'settings') frameSays({ offers: readSettings(said.settings) });
      if (said.rounds === 'key' && typeof said.key === 'string') {
        // (Nothing small can be open where the frame has the keyboard, or it would have it: an ESC from here is never let go by.)
        if (gameKey({ key: said.key, repeat: false, held: false, target: document.body }) === 'pass') openGameSettings();
      }
    };
    window.addEventListener('message', heard);
    const stopSettings = onFrameSetting((id, value) => tell({ game: 'set', id, value }));
    onGoodbye(() => {
      window.clearTimeout(late);
      tell({ game: 'bye' });
    });
    return () => {
      onGoodbye(null);
      window.clearTimeout(late);
      window.removeEventListener('message', heard);
      stopSettings();
      setFramed(null);
    };
  }, []);

  useEffect(() => {
    coveredNow.current = covered;
    if (ready.current) frame.current?.contentWindow?.postMessage({ game: covered ? 'cover' : 'play' }, window.location.origin);
  }, [covered]);

  return (
    <iframe
      ref={frame}
      src="/arcade/rounds?frame=1"
      title={playTitle('rounds')}
      allow="autoplay; gamepad; clipboard-write"
      className="game-frame z-backdrop"
      data-game-frame=""
      data-game-keep=""
      data-covered={covered ? 'yes' : undefined}
      data-leaving={leaving ? 'yes' : undefined}
    />
  );
}

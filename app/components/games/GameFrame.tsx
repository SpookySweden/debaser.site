'use client';

import { useEffect, useRef } from 'react';
import { closeGame, frameSays, playTitle, type FrameSetting } from '../../lib/games/background-game';
import { gameKey, setFramed } from '../../lib/games/game-keys';
import { onFrameSetting } from '../../lib/games/frame-words';

/** How long a framed game may take to draw its first picture. */
const READY_MS = 20_000;

/** What the game's own page says (`public/rounds/`): only from our own address, and only from this frame. */
type Said = { rounds?: string; why?: unknown; online?: unknown; key?: unknown; list?: unknown };

const settingsOf = (list: unknown): FrameSetting[] =>
  Array.isArray(list)
    ? list.slice(0, 24).flatMap((each: Partial<FrameSetting>) =>
        typeof each?.id === 'string' && typeof each.label === 'string' ? [{ id: each.id, label: each.label.slice(0, 40), kind: each.kind === 'switch' ? ('switch' as const) : ('press' as const), on: each.on === true }] : [],
      )
    : [];

/**
 * ROUNDS behind the site: its own page (`/arcade/rounds`) in a frame over the background, which stands still meanwhile. The two speak by
 * messages. Here: `cover` while the site or the settings lie over it, `play` when they are gone, `set` for one of its settings, `bye`
 * before it goes. There: `ready`, `cannot`, `state`, `settings`, and the keys that are the site's (`key`).
 */
export default function GameFrame({ covered }: { covered: boolean }) {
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
      if (said.rounds === 'ready') {
        ready.current = true;
        frameSays({ ready: true });
        setFramed(own.contentWindow);
        began();
      }
      if (said.rounds === 'cannot') closeGame(`${playTitle('rounds')} DID NOT START${typeof said.why === 'string' && said.why !== '' ? `: ${said.why.slice(0, 120).toUpperCase()}` : '.'}`);
      if (said.rounds === 'state') frameSays({ online: said.online === true });
      if (said.rounds === 'settings') frameSays({ offers: settingsOf(said.list) });
      if (said.rounds === 'key' && typeof said.key === 'string') gameKey({ key: said.key, repeat: false, held: false, target: document.body });
    };
    window.addEventListener('message', heard);
    const stopSettings = onFrameSetting((id) => tell({ game: 'set', id }));
    return () => {
      tell({ game: 'bye' });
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
    />
  );
}

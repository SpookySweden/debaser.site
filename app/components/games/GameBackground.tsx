'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { closeGame, forgetTrouble, gameNow, gameOnServer, gameSettingsOpen, playTitle, subscribeToGame, subscribeToGameSettings } from '../../lib/games/background-game';
import { siteOpened, startGameKeys } from '../../lib/games/game-keys';
import { gamesOn, gamesOnServer, subscribeToGamesOn } from '../../lib/games/games-on';
import { siteHidden, subscribeToSiteHidden } from '../../lib/ui/site-hidden';
import GameFrame from './GameFrame';
import GameSettingsWindow from './GameSettingsWindow';
import KeyWords from './KeyWords';

/** How long the line of keys stands as a game begins, and how long why one did not start. */
const LINE_MS = 7000;
const TROUBLE_MS = 12_000;
/** How long the universe may take to be there at all. */
const SKY_MS = 15_000;

/**
 * The game behind the site (`../../lib/games/background-game.ts`): its keys, the frame of a game that is a page of its own, its
 * settings, and the few words that say how to get out. Mounted in the layout; draws nothing without a game.
 */
export default function GameBackground() {
  const on = useSyncExternalStore(subscribeToGamesOn, gamesOn, gamesOnServer);
  useEffect(() => (on ? startGameKeys() : undefined), [on]);
  return on ? <Running /> : null;
}

function Running() {
  const game = useSyncExternalStore(subscribeToGame, gameNow, gameOnServer);
  const settings = useSyncExternalStore(subscribeToGameSettings, gameSettingsOpen, () => false);

  // Gone with the desktop (a page of the phone's, or this piece broke): the game goes too, or the page would stay out of sight.
  useEffect(() => () => closeGame(), []);

  // Gone to another page, or the site window brought back, from the bar: the site comes back with it.
  const pathname = usePathname();
  const was = useRef(pathname);
  useEffect(() => {
    if (was.current !== pathname) siteOpened();
    was.current = pathname;
  }, [pathname]);
  useEffect(() => subscribeToSiteHidden(() => (siteHidden() ? undefined : siteOpened())), []);

  // The universe is the background's own: nothing of it there after a while means that it can't be drawn here.
  useEffect(() => {
    if (game.id !== 'cyclical') return;
    const timer = window.setTimeout(() => {
      // (Its canvas wears `data-ground` once something draws on it, here or on a thread: CanvasBackdrop.tsx.)
      if (document.querySelector('[data-backdrop-scene="cyclical"] canvas[data-ground]') === null) closeGame(`${playTitle('cyclical')} DID NOT START: THIS BROWSER COULD NOT DRAW IT.`);
    }, SKY_MS);
    return () => window.clearTimeout(timer);
  }, [game.id, game.entered]);

  return (
    <>
      {game.frame === null ? null : <GameFrame key={game.frame} covered={game.id !== 'rounds' || !game.away || settings} leaving={game.id !== 'rounds'} />}
      {game.id === 'rounds' && settings ? <GameSettingsWindow /> : null}
      {game.id === null ? null : <KeysLine key={game.entered} />}
      {game.trouble === null ? null : <Trouble key={game.trouble} words={game.trouble} />}
    </>
  );
}

/** ESC SETTINGS · TAB THE SITE · F11 FULL SCREEN, as a game begins. It takes no press, and the browser's own line stands at the top. */
function KeysLine() {
  const [there, setThere] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setThere(false), LINE_MS);
    return () => window.clearTimeout(timer);
  }, []);
  if (!there) return null;
  return (
    <div className="game-line z-sky-label frame bg-hardware text-key" role="status" data-game-keep="" data-game-line="">
      <KeyWords />
    </div>
  );
}

function Trouble({ words }: { words: string }) {
  useEffect(() => {
    const timer = window.setTimeout(forgetTrouble, TROUBLE_MS);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <div className="game-line game-trouble z-sky-label bg-bubble-pale text-key" role="alert" data-game-keep="" data-game-trouble="">
      {words}
    </div>
  );
}

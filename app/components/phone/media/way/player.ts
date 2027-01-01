'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { closeFloatingIfMine, floatingClock, playCount, playFloating, subscribeToFloatingClock } from '../../../../lib/ui/floating-player';
import { EMBED_SOURCE_SANDBOX, embedUrl } from '../../../../lib/web/embed-sources';
import { embedTimeSource, embedWithPlace, type TimeSource } from '../../../../lib/web/embed-time';
import { WEB_EMBED_SANDBOX } from '../../../../lib/web/official-embed';
import { startingEmbed } from '../../../../lib/web/row-addresses';
import { keepBegun } from './kept';
import type { Watch } from './things';

/** KINO's players, the one that starts most surely first (ten films each, tried at home 2027-01-01). */
export const PLAYERS = [
  { id: 'vidsrc', label: 'Player 1' },
  { id: 'vidlink', label: 'Player 2' },
  { id: 'nontongo', label: 'Player 3' },
] as const;
export type PlayerId = (typeof PLAYERS)[number]['id'];

export type Now = { thing: Watch; season?: number; episode?: number; from: number; player: PlayerId };
export const playIdOf = (now: Now) => `way:${now.thing.id}${now.season === undefined ? '' : `:${now.season}:${now.episode}`}`;

/** The address of a film in one player: told to start by itself, and where to go on. */
function filmAddress(now: Now): string | null {
  const { thing, season, episode, from, player } = now;
  if (thing.tmdb === undefined) return null;
  const plain = embedUrl(player, thing.kind === 'show' ? 'tv' : 'movie', thing.tmdb, season, episode);
  if (plain === null) return null;
  const url = new URL(plain);
  if (player === 'vidsrc') url.searchParams.set('autoplay', '1');
  if (player === 'vidlink') url.searchParams.set('autoplay', 'true');
  if (from >= 30 && player === 'vidsrc') url.searchParams.set('startAt', String(Math.floor(from)));
  if (from >= 30 && player === 'vidlink') url.searchParams.set('startAt', String(Math.floor(from)));
  return url.toString();
}

/** Starts a thing in the site's one player. False when it can only be seen where it lives. */
export function startWatching(now: Now): boolean {
  const { thing } = now;
  const film = thing.kind !== 'video' && thing.tmdb !== undefined;
  const plain = film ? filmAddress(now) : thing.embed === undefined ? null : startingEmbed(thing.embed, thing.platform);
  if (plain === null) return false;
  const timeFrom: TimeSource | null = film ? embedTimeSource(plain) : thing.platform === 'youtube' ? 'youtube' : thing.platform === 'vimeo' ? 'vimeo' : null;
  const src = film ? plain : embedWithPlace(plain, timeFrom, now.from, window.location.origin);
  playFloating({
    id: playIdOf(now),
    title: thing.title,
    shape: 'video',
    player: {
      kind: 'frame',
      src,
      frameTitle: thing.title,
      // (YouTube's player asks to know whose page it stands in.)
      referrerPolicy: thing.platform === 'youtube' ? 'strict-origin' : 'no-referrer',
      sandbox: film ? EMBED_SOURCE_SANDBOX : WEB_EMBED_SANDBOX,
      allow: 'autoplay; fullscreen',
      allowFullScreen: true,
      timeFrom,
    },
  });
  return true;
}

export const stopWatching = (now: Now) => closeFloatingIfMine(playIdOf(now));

const noClock = () => null;
/** VidSrc takes an order to play, by its own documents, once it has loaded; so it is asked until it runs. */
const ASKS = 12;

/**
 * What the player says of itself: it runs, it stands (it has had its time and hasn't begun), or it never says anything. Keeps, too,
 * how far one is, for "go on with".
 */
export function usePlaying(now: Now | null): 'coming' | 'runs' | 'stands' {
  const clock = useSyncExternalStore(subscribeToFloatingClock, floatingClock, noClock);
  const id = now === null ? null : `${playIdOf(now)}:${now.player}`;
  const [late, setLate] = useState<string | null>(null);
  const [ran, setRan] = useState<string | null>(null);
  const moving = now !== null && clock !== null && clock.play === playCount() && clock.seconds > now.from + 0.4 && !clock.paused;
  if (moving && id !== ran) setRan(id);
  const runs = id !== null && ran === id;

  useEffect(() => {
    if (id === null) return;
    const timer = window.setTimeout(() => setLate(id), 7000);
    return () => window.clearTimeout(timer);
  }, [id]);

  useEffect(() => {
    if (id === null || runs || !id.endsWith(':vidsrc')) return;
    let asked = 0;
    const timer = window.setInterval(() => {
      asked += 1;
      if (asked > ASKS) window.clearInterval(timer);
      const frame = document.querySelector<HTMLIFrameElement>('iframe[src^="https://vidsrc.sh/"]');
      frame?.contentWindow?.postMessage({ player: true, action: 'play' }, 'https://vidsrc.sh');
    }, 1000);
    return () => window.clearInterval(timer);
  }, [id, runs]);

  useEffect(() => {
    if (now === null) return;
    const play = playCount();
    let at = now.from;
    let length: number | undefined;
    const keep = () => {
      const said = floatingClock();
      if (said !== null && said.play === play && said.seconds > 0) {
        at = said.seconds;
        if (said.duration > 0) length = said.duration;
      }
      keepBegun({ thing: now.thing, season: now.season, episode: now.episode, at, ...(length === undefined ? {} : { length }), when: Date.now(), player: now.player });
    };
    keep();
    const timer = window.setInterval(keep, 10000);
    return () => {
      window.clearInterval(timer);
      keep();
    };
  }, [now]);

  return runs ? 'runs' : late === id && id !== null ? 'stands' : 'coming';
}

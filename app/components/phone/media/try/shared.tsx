'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { isReadable } from '../../../../lib/books/types';
import { announceCardBox } from '../../../../lib/phone/media/video-dock';
import { closeFloatingIfMine, playFloating, registerBox } from '../../../../lib/ui/floating-player';
import { EMBED_SOURCE_SANDBOX, FALLBACK_EMBED_SOURCES } from '../../../../lib/web/embed-sources';
import { startingEmbed } from '../../../../lib/web/row-addresses';
import type { WebPlatform } from '../../../../lib/web/types';
import { factsOf, found, KIND_WORDS, noteOpenedHere, type Thing } from './data';

/** VidLink, told to start by itself: one tap plays. VidSrc asks for a second and a third, with an advert between (tried 2027-01-01). */
const VIDLINK = FALLBACK_EMBED_SOURCES.find((source) => source.id === 'vidlink');
function filmAddress(thing: Thing): string | null {
  if (VIDLINK === undefined || thing.tmdb === undefined) return null;
  return `${thing.kind === 'film' ? VIDLINK.movieUrl(thing.tmdb) : VIDLINK.tvUrl(thing.tmdb, 1, 1)}?autoplay=true`;
}

/** What a tap does: a player here, the site's own reader, or the site it is on. */
export function useOpen(): { on: Thing | null; open: (thing: Thing) => void; close: () => void } {
  const router = useRouter();
  const [on, setOn] = useState<Thing | null>(null);
  const close = () => {
    if (on !== null) closeFloatingIfMine(`try:${on.id}`);
    setOn(null);
  };
  const open = (thing: Thing) => {
    noteOpenedHere(thing);
    if (thing.kind === 'book' && isReadable(thing.id)) {
      router.push(`/m/read/${encodeURIComponent(thing.id)}`);
      return;
    }
    const film = thing.platform === 'kino' && thing.tmdb !== undefined;
    const src = film ? filmAddress(thing) : thing.embed === undefined ? null : startingEmbed(thing.embed, thing.platform as WebPlatform);
    if (src === null && thing.kind !== 'picture') {
      window.open(thing.link, '_blank', 'noopener,noreferrer');
      return;
    }
    if (on !== null) closeFloatingIfMine(`try:${on.id}`);
    setOn(thing);
    if (thing.kind === 'picture' || src === null) return;
    playFloating({
      id: `try:${thing.id}`,
      title: thing.title,
      shape: 'video',
      player: { kind: 'frame', src, frameTitle: thing.title, referrerPolicy: thing.platform === 'youtube' ? 'strict-origin' : 'no-referrer', sandbox: film ? EMBED_SOURCE_SANDBOX : 'allow-scripts allow-same-origin', allow: 'autoplay; fullscreen', allowFullScreen: film, timeFrom: thing.platform === 'youtube' ? 'youtube' : null },
    });
  };
  return { on, open, close };
}

type Stepped = { tryDepth?: number } | null;
const depthBehind = () => (window.history.state as Stepped)?.tryDepth ?? 0;

/**
 * The phone's own back steps out of a sketch one level at a time (what plays, FIND, a word held, a crate) before it leaves MEDIA.
 * `depth` is how many levels in one is, `out` leaves the innermost. Returns a name for the pane that scrolls, another after
 * every step: the site puts a pane back where it stood at each step of the history (SiteHistoryKeeper), finding it by its name,
 * and a sketch keeps its own place.
 */
export function useSteps(depth: number, out: () => void): string {
  const [step, setStep] = useState({ depth, n: 0 });
  if (step.depth !== depth) setStep({ depth, n: step.n + 1 });
  const now = useRef({ depth, out });
  const was = useRef<number | null>(null);
  useLayoutEffect(() => {
    now.current = { depth, out };
  });
  useEffect(() => {
    const before = was.current;
    was.current = depth;
    const behind = depthBehind();
    // (Deeper only by a touch: a step nobody made would be skipped by the browser. Less deep by our own keys: the address follows.)
    if (before !== null && depth > before) for (let n = behind + 1; n <= depth; n += 1) window.history.pushState({ tryDepth: n }, '');
    else if (behind > depth) window.history.go(depth - behind);
  }, [depth]);
  useEffect(() => {
    const popped = () => {
      if (window.location.pathname.endsWith('/media') && depthBehind() < now.current.depth) now.current.out();
    };
    window.addEventListener('popstate', popped);
    return () => window.removeEventListener('popstate', popped);
  }, []);
  return `media-try-${step.n}`;
}

/** What is playing, at the top of the page; what one was looking at stays where it is under it. */
export function Screen({ thing, onClose }: { thing: Thing; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const picture = thing.kind === 'picture';
  useLayoutEffect(() => {
    const element = box.current;
    if (element === null || picture) return;
    const off = registerBox(`try:${thing.id}`, element);
    const quiet = announceCardBox(`try:${thing.id}`, element);
    return () => {
      quiet();
      off();
    };
  }, [thing, picture]);
  return (
    <section className="try-screen" aria-label={`Playing ${thing.title}`}>
      <div ref={box} className="try-screen-box" data-picture={picture || undefined}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {picture ? <img src={thing.pic} alt={thing.title} referrerPolicy="no-referrer" /> : null}
      </div>
      {thing.platform === 'kino' ? <p className="try-screen-hint">Stands still? Press the play key in the picture.</p> : null}
      <div className="try-screen-line">
        <p>{thing.title}</p>
        <button type="button" onClick={onClose} data-explain="Stops this and goes back to where you were.">
          CLOSE
        </button>
      </div>
    </section>
  );
}

/** A cover; where a thing has none (or it does not come) its name in large type on a plain sleeve. */
export function Cover({ thing, eager = false, whole = false }: { thing: Thing; eager?: boolean; whole?: boolean }) {
  const [broke, setBroke] = useState(false);
  if (thing.pic === undefined || broke)
    return (
      <span className="try-sleeve" data-kind={thing.kind} aria-hidden="true">
        <b>{thing.title}</b>
        <i>{[thing.maker, thing.words[0]].filter(Boolean).join(' · ')}</i>
      </span>
    );
  return (
    // A hotlinked cover, as MEDIA's cards load them.
    // eslint-disable-next-line @next/next/no-img-element
    <img className="try-cover" data-whole={whole || undefined} src={thing.pic} alt="" draggable={false} loading={eager ? 'eager' : 'lazy'} decoding={whole ? 'sync' : 'async'} referrerPolicy="no-referrer" onError={() => setBroke(true)} />
  );
}

/**
 * The one line under the thumb. On the left where one is, or what one holds (a tap steps out of it); on the right the one word
 * one reaches for, FIND: names, makers, "60s", "samurai". What is found comes while one types.
 */
export function Foot({ up, setUp, onPick, children }: { up: boolean; setUp: (up: boolean) => void; onPick: (thing: Thing) => void; children?: ReactNode }) {
  const [typed, setTyped] = useState('');
  const key = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const rows = useMemo(() => found(typed), [typed]);
  useEffect(() => {
    if (up) field.current?.focus();
  }, [up]);
  const shut = () => {
    setUp(false);
    window.setTimeout(() => key.current?.focus({ preventScroll: true }), 0);
  };
  return (
    <>
      <div className="try-foot">
        <div className="try-foot-words">{children}</div>
        <button ref={key} type="button" className="try-find-key" onClick={() => setUp(true)} data-explain="Finds something by its name, its maker, a year or a word.">
          FIND
        </button>
      </div>
      {up ? (
        <div className="try-find" role="dialog" aria-label="Find something" onKeyDown={(event) => (event.key === 'Escape' ? shut() : undefined)}>
          <div className="try-find-line">
            <input ref={field} value={typed} onChange={(event) => setTyped(event.target.value)} placeholder="A name, a year, a word" aria-label="What to find" autoComplete="off" autoCapitalize="off" spellCheck={false} enterKeyHint="search" />
            <button type="button" onClick={shut} data-explain="Closes this and goes back to where you were.">
              CLOSE
            </button>
          </div>
          <p role="status" className="sr-only">
            {typed === '' ? '' : `${rows.length} found`}
          </p>
          <ul>
            {rows.map((thing) => (
              <li key={thing.id}>
                <button
                  type="button"
                  onClick={() => {
                    setUp(false);
                    onPick(thing);
                  }}
                  data-explain={`Closes this list and takes you to ${thing.title}.`}
                >
                  <span className="try-find-pic">
                    <Cover thing={thing} />
                  </span>
                  <span>
                    <b>{thing.title}</b>
                    <i>{factsOf(thing)}</i>
                  </span>
                </button>
              </li>
            ))}
            {typed !== '' && rows.length === 0 ? <li className="try-none">Nothing by that name here.</li> : null}
          </ul>
        </div>
      ) : null}
    </>
  );
}

export const actOf = (thing: Thing) => KIND_WORDS[thing.kind].act;

export function useStill(): boolean {
  const [still, setStill] = useState(false);
  useEffect(() => {
    const asks = window.matchMedia('(prefers-reduced-motion: reduce)');
    const look = () => setStill(asks.matches);
    look();
    asks.addEventListener('change', look);
    return () => asks.removeEventListener('change', look);
  }, []);
  return still;
}

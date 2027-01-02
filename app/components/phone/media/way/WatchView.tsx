'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { YOUTUBE_LINK_ON } from '../../../../lib/web/youtube-link';
import DiscFoot from '../../../disc/DiscFoot';
import Find from './Find';
import { keepPart, keptNow } from './kept';
import Kino from './Kino';
import { startWatching, stopWatching, type Now } from './player';
import Showing from './Showing';
import Sideways from './Sideways';
import { behind, useSteps } from './steps';
import type { Watch } from './things';
import { useHeld } from './use-held';
import { NOT_THE_LIST, useTurns } from './use-turns';
import Videos from './Videos';

export type WatchPart = 'kino' | 'youtube' | 'all';
/** A touch on a thing: it plays. `among`: the list it stood in, for what is like it. */
export type Play = (now: Now, among: readonly Watch[]) => void;
const PARTS: readonly { id: WatchPart; label: string }[] = [
  { id: 'kino', label: 'KINO' },
  { id: 'youtube', label: 'YOUTUBE' },
  { id: 'all', label: 'ALL' },
];
const isPart = (value: string | undefined): value is WatchPart => PARTS.some((each) => each.id === value);

/** WATCH: KINO, YOUTUBE and ALL, each made for how one looks for that sort of thing. */
export default function WatchView({ chosen, onDoors, goes }: { /** Gone on with from the doors: it plays at once. */ goes?: Now; /** Come in by the three doors just now: back leads to them. */ chosen: boolean; onDoors: () => void }) {
  const [part, setPart] = useState<WatchPart>(() => {
    const kept = keptNow().parts.watch;
    return isPart(kept) ? kept : 'kino';
  });
  const [today] = useState(() => Date.now());
  // (Back from LIVE, YOUR YOUTUBE or the whole list: FIND is as it was left, with its words. Held as one goes: the record takes a
  // link, and this view with it, before a click on it is heard here.)
  const [found, setFound] = useHeld<string | null>('watch:find', null);
  const [back] = useState(() => ({ chosen: behind() > (found === null ? 0 : 1), finding: found !== null && behind() > 0 }));
  const [finding, setOpen] = useState(back.finding);
  const setFinding = (on: boolean) => {
    setOpen(on);
    setFound(on ? '' : null);
  };
  const deep = chosen || back.chosen;
  const [word, setWord] = useHeld<string | null>('kino:word', null);
  const [now, setNow] = useState<{ now: Now; among: readonly Watch[] } | null>(null);
  const top = useRef<HTMLDivElement>(null);

  const play = useCallback<Play>((next, among) => {
    if (!startWatching(next)) {
      window.open(next.thing.url, '_blank', 'noopener,noreferrer');
      return;
    }
    setNow({ now: next, among });
  }, []);
  const close = useCallback(() => {
    setNow((on) => {
      if (on !== null) stopWatching(on.now);
      return null;
    });
  }, []);
  useEffect(() => {
    if (goes === undefined) return;
    const timer = window.setTimeout(() => play(goes, keptNow().begun.map((each) => each.thing)), 0);
    return () => window.clearTimeout(timer);
  }, [goes, play]);
  const playing = useRef<Now | null>(null);
  useEffect(() => {
    playing.current = now?.now ?? null;
  });
  useEffect(() => () => void (playing.current !== null && stopWatching(playing.current)), []);

  useSteps((deep ? 1 : 0) + (finding ? 1 : 0) + (now === null ? 0 : 1), () => (now !== null ? close() : finding ? setFinding(false) : onDoors()));

  const list = useRef<HTMLDivElement>(null);
  const put = useCallback((to: WatchPart) => {
    setPart(to);
    keepPart('watch', to);
  }, []);
  const { turn, aim } = useTurns(top, PARTS, part, put);

  return (
    <div ref={top} className="way">
      <nav className="way-parts" aria-label="What to watch">
        {PARTS.map((each) => (
          <button key={each.id} type="button" aria-pressed={part === each.id} onClick={() => turn(each.id)} data-explain={each.id === 'kino' ? 'Shows films and series, new and old.' : each.id === 'youtube' ? 'Shows videos from YouTube and PeerTube.' : 'Shows everything there is to watch: films, series, clips, old recordings.'}>
            {each.label}
          </button>
        ))}
      </nav>
      <p className="way-also">
        <Link href="/m/media?live=1" data-explain="Shows what is live right now, on Twitch and YouTube. The phone's back leads here again.">
          Live now
        </Link>
        {YOUTUBE_LINK_ON ? (
          <Link href="/m/media?home=youtube" data-explain="Shows new videos from the channels you follow on YouTube, and your likes. Only you see it.">
            Your YouTube
          </Link>
        ) : null}
        <Link href="/m/media?type=all" data-explain="Opens the one long list of everything, with a box that searches every source at once.">
          Everything
        </Link>
      </p>
      <div ref={list} className="way-goes">
        {part === 'kino' ? <Kino today={today} word={word} setWord={setWord} play={play} /> : <Videos key={part} which={part} today={today} play={play} />}
      </div>
      <Sideways slides={list} within=".disc-page" but={NOT_THE_LIST} aim={aim} />
      {finding ? <Find part={part} today={today} had={back.finding ? (found ?? '') : ''} onTyped={setFound} onPlay={play} /> : null}
      {now !== null ? (
        <Showing
          now={now.now}
          among={now.among}
          today={today}
          onChange={(next) => {
            if (startWatching(next)) setNow((on) => ({ now: next, among: on?.among ?? [] }));
          }}
          onWord={
            part === 'kino' && !finding
              ? (each) => {
                  close();
                  setWord(each);
                }
              : null
          }
        />
      ) : null}
      <DiscFoot
        // (Always there: in a long list one would not know the way out. It lies over covers, not over what one reads.)
        stays
        left={
          <button type="button" className="disc-foot-word disc-foot-line disc-foot-left" onClick={() => (now !== null ? close() : finding ? setFinding(false) : onDoors())} data-explain={now !== null || finding ? 'Goes back to the list, where you were.' : 'Watch, read or listen: choose again.'}>
            {now !== null || finding ? '‹ BACK' : 'WATCH ▾'}
          </button>
        }
        right={
          <button type="button" className="disc-foot-word disc-foot-line" onClick={() => (finding && now === null ? undefined : (close(), setFinding(true)))} data-explain="Looks for something by its name.">
            FIND
          </button>
        }
      />
    </div>
  );
}

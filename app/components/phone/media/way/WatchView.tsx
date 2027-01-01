'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import DiscFoot from '../../../disc/DiscFoot';
import Find from './Find';
import { keepPart, keptNow } from './kept';
import Kino from './Kino';
import { startWatching, stopWatching, type Now } from './player';
import Showing from './Showing';
import { useSteps } from './steps';
import type { Watch } from './things';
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

/** What is nearest to a thing in the list it stood in: the words they share, else who made it, else the list as it goes on. */
function nearOf(thing: Watch, among: readonly Watch[]): Watch[] {
  const at = among.findIndex((each) => each.id === thing.id);
  const rest = [...among.slice(at + 1), ...among.slice(0, Math.max(0, at))].filter((each) => each.id !== thing.id);
  const near = (other: Watch) => other.words.filter((word) => thing.words.includes(word)).length * 2 + (other.maker !== undefined && other.maker === thing.maker ? 3 : 0);
  return rest.map((each, n) => ({ each, n, near: near(each) })).sort((a, b) => b.near - a.near || a.n - b.n).map((each) => each.each);
}

/** WATCH: KINO, YOUTUBE and ALL, each made for how one looks for that sort of thing. */
export default function WatchView({ chosen, onDoors, goes }: { /** Gone on with from the doors: it plays at once. */ goes?: Now; /** Come in by the three doors just now: back leads to them. */ chosen: boolean; onDoors: () => void }) {
  const [part, setPart] = useState<WatchPart>(() => {
    const kept = keptNow().parts.watch;
    return isPart(kept) ? kept : 'kino';
  });
  const [today] = useState(() => Date.now());
  const [finding, setFinding] = useState(false);
  const [word, setWord] = useState<string | null>(null);
  const [now, setNow] = useState<{ now: Now; near: Watch[] } | null>(null);
  const top = useRef<HTMLDivElement>(null);

  const play = useCallback<Play>((next, among) => {
    if (!startWatching(next)) {
      window.open(next.thing.url, '_blank', 'noopener,noreferrer');
      return;
    }
    setNow({ now: next, near: nearOf(next.thing, among) });
  }, []);
  const close = useCallback(() => {
    setNow((on) => {
      if (on !== null) stopWatching(on.now);
      return null;
    });
  }, []);
  useEffect(() => {
    if (goes === undefined) return;
    const timer = window.setTimeout(() => play(goes, []), 0);
    return () => window.clearTimeout(timer);
  }, [goes, play]);
  const playing = useRef<Now | null>(null);
  useEffect(() => {
    playing.current = now?.now ?? null;
  });
  useEffect(() => () => void (playing.current !== null && stopWatching(playing.current)), []);

  useSteps((chosen ? 1 : 0) + (finding ? 1 : 0) + (now === null ? 0 : 1), () => (now !== null ? close() : finding ? setFinding(false) : onDoors()));

  const turn = (to: WatchPart) => {
    setPart(to);
    setWord(null);
    keepPart('watch', to);
    top.current?.closest('.disc-page')?.scrollTo({ top: 0, behavior: 'instant' });
  };

  return (
    <div ref={top} className="way">
      <nav className="way-parts" aria-label="What to watch">
        {PARTS.map((each) => (
          <button key={each.id} type="button" aria-pressed={part === each.id} onClick={() => turn(each.id)} data-explain={each.id === 'kino' ? 'Shows films and series, new and old.' : each.id === 'youtube' ? 'Shows videos from YouTube and PeerTube.' : 'Shows everything there is to watch: films, series, clips, old recordings.'}>
            {each.label}
          </button>
        ))}
      </nav>
      {part === 'kino' ? <Kino today={today} word={word} setWord={setWord} play={play} /> : <Videos key={part} which={part} today={today} play={play} />}
      {finding ? <Find part={part} today={today} onPlay={play} /> : null}
      {now !== null ? (
        <Showing
          now={now.now}
          near={now.near}
          today={today}
          onChange={(next) => {
            if (startWatching(next)) setNow((on) => ({ now: next, near: on === null || next.thing.id === on.now.thing.id ? (on?.near ?? []) : nearOf(next.thing, [on.now.thing, ...on.near]) }));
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

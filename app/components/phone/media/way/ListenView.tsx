'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import DiscFoot from '../../../disc/DiscFoot';
import { useMusicPlayer } from '../../../MusicPlayerProvider';
import FindListen from './FindListen';
import type { Hearing } from './hear';
import HearingNow, { NowLine } from './HearingNow';
import { keepPart, keptNow } from './kept';
import Music from './Music';
import { startWatching, stopWatching, type Now } from './player';
import Showing from './Showing';
import SoundShelves from './SoundShelves';
import type { Sound } from './sounds';
import { useSteps } from './steps';
import type { Watch } from './things';
import type { Play } from './WatchView';

export type ListenPart = 'music' | 'radio' | 'aloud';
const PARTS: readonly { id: ListenPart; label: string; explain: string }[] = [
  { id: 'music', label: 'MUSIC', explain: 'Shows songs, records, concerts and music videos.' },
  { id: 'radio', label: 'RADIO', explain: 'Shows old radio plays and shows.' },
  { id: 'aloud', label: 'READ ALOUD', explain: 'Shows whole books that somebody reads to you.' },
];
const isPart = (value: string | undefined): value is ListenPart => PARTS.some((each) => each.id === value);

/** LISTEN: a touch and it plays, in the site's one player; the line above the foot holds what is on. */
export default function ListenView({ chosen, onDoors, hearing, goes }: { hearing: Hearing; /** Gone on with from the doors: it is open at once. */ goes?: Sound; /** Come in by the three doors just now: back leads to them. */ chosen: boolean; onDoors: () => void }) {
  const [part, setPart] = useState<ListenPart>(() => {
    const kept = keptNow().parts.listen;
    return isPart(kept) ? kept : 'music';
  });
  const [today] = useState(() => Date.now());
  const [finding, setFinding] = useState(false);
  /** Open over the list: what one hears (`null` in it: put on elsewhere), or a music video. */
  const [open, setOpen] = useState<{ sound: Sound | null } | null>(null);
  const [video, setVideo] = useState<{ now: Now; near: readonly Watch[] } | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const player = useMusicPlayer();
  const { playing, toggle } = player;

  const play = useCallback<Play>(
    (next, among) => {
      if (!startWatching(next)) {
        window.open(next.thing.url, '_blank', 'noopener,noreferrer');
        return;
      }
      // (One thing sounds at a time.)
      if (playing) toggle();
      setVideo({ now: next, near: among.filter((each) => each.id !== next.thing.id) });
    },
    [playing, toggle],
  );
  const close = useCallback(() => {
    setVideo((on) => {
      if (on !== null) stopWatching(on.now);
      return null;
    });
  }, []);
  // (A level of its own, entered after the door's: back leads to the list.)
  useEffect(() => {
    if (goes === undefined) return;
    const timer = window.setTimeout(() => setOpen({ sound: goes }), 0);
    return () => window.clearTimeout(timer);
  }, [goes]);
  const seen = useRef<Now | null>(null);
  useEffect(() => {
    seen.current = video?.now ?? null;
  });
  useEffect(() => () => void (seen.current !== null && stopWatching(seen.current)), []);

  const out = () => (video !== null ? close() : open !== null ? setOpen(null) : finding ? setFinding(false) : onDoors());
  useSteps((chosen ? 1 : 0) + (finding ? 1 : 0) + (open === null ? 0 : 1) + (video === null ? 0 : 1), out);
  const inside = video !== null || open !== null || finding;
  const turn = (to: ListenPart) => {
    setPart(to);
    keepPart('listen', to);
    top.current?.closest('.disc-page')?.scrollTo({ top: 0, behavior: 'instant' });
  };
  const show = (sound: Sound) => setOpen({ sound });
  return (
    <div ref={top} className="way way-listen" data-hears={player.track !== undefined || undefined}>
      <nav className="way-parts" aria-label="What to hear">
        {PARTS.map((each) => (
          <button key={each.id} type="button" aria-pressed={part === each.id} onClick={() => turn(each.id)} data-explain={`${each.explain} Touch another word for the others.`}>
            {each.label}
          </button>
        ))}
      </nav>
      {part === 'music' ? <Music today={today} hearing={hearing} play={play} /> : <SoundShelves key={part} of={part} hearing={hearing} onPressed={show} />}
      {finding ? <FindListen part={part} today={today} hearing={hearing} play={play} onPressed={show} /> : null}
      {open !== null ? <HearingNow sound={open.sound} hearing={hearing} /> : null}
      {video !== null ? <Showing now={video.now} near={video.near} today={today} onChange={(next) => play(next, [video.now.thing, ...video.near])} onWord={null} /> : null}
      {open === null && video === null ? <NowLine onOpen={() => setOpen({ sound: keptNow().heard.find((each) => each.thing.id === hearing.onId)?.thing ?? null })} /> : null}
      <DiscFoot
        stays
        left={
          <button type="button" className="disc-foot-word disc-foot-line disc-foot-left" onClick={out} data-explain={inside ? 'Goes back to the list, where you were. What is on plays on.' : 'Watch, read or listen: choose again.'}>
            {inside ? '‹ BACK' : 'LISTEN ▾'}
          </button>
        }
        right={
          <button
            type="button"
            className="disc-foot-word disc-foot-line"
            onClick={() => {
              close();
              setOpen(null);
              setFinding(true);
            }}
            data-explain="Looks for something to hear, by its name or who made it."
          >
            FIND
          </button>
        }
      />
    </div>
  );
}
